require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const School = require('./models/School');
const User = require('./models/User');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Student = require('./models/Student');
const Grade = require('./models/Grade');
const Absence = require('./models/Absence');
const Payment = require('./models/Payment');

const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const clamp = (v) => Math.max(0, Math.min(20, Math.round(v * 10) / 10));

// Lecture du CSV UCI (séparateur ;) : on garde seulement G1, G2, G3 et absences
function loadRows() {
  const lines = fs.readFileSync(path.join(__dirname, 'data', 'student-mat.csv'), 'utf8')
    .trim().split(/\r?\n/);
  const head = lines[0].split(';').map((h) => h.replace(/"/g, ''));
  return lines.slice(1).map((l) => {
    const v = l.split(';').map((x) => x.replace(/"/g, ''));
    const o = Object.fromEntries(head.map((h, i) => [h, v[i]]));
    return { g: [+o.G1, +o.G2, +o.G3], absences: +o.absences };
  });
}
const ROWS = loadRows();

const SCHOOLS = [
  { name: 'École Les Oliviers', city: 'Sousse', slug: 'oliviers', capacity: 300 },
  { name: 'Collège Ibn Khaldoun', city: 'Tunis', slug: 'khaldoun', capacity: 350 }
];
const PASSWORDS = {
  admin: 'Admin@2026', directeur: 'Directeur@2026', enseignant: 'Prof@2026',
  comptable: 'Compta@2026', parent: 'Parent@2026', eleve: 'Eleve@2026'
};
const FIRST = ['Ahmed', 'Sarra', 'Youssef', 'Mariem', 'Omar', 'Ines', 'Yassine', 'Nour', 'Rayan', 'Amal', 'Karim', 'Salma'];
const LAST = ['Ben Ali', 'Trabelsi', 'Gharbi', 'Jebali', 'Mejri', 'Bouzid', 'Hamdi', 'Saidi', 'Chebbi', 'Dridi'];
const SUBJECTS = ['Mathématiques', 'Français', 'Arabe', 'Anglais', 'Sciences'];
const YEARS = [2022, 2023, 2024, 2025, 2026];
const WEIGHTS = [0.16, 0.18, 0.2, 0.22, 0.24]; // croissance des inscriptions

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([School, User, Class, Subject, Student, Grade, Absence, Payment].map((M) => M.deleteMany({})));

  const hashes = {};
  for (const [role, pwd] of Object.entries(PASSWORDS)) hashes[role] = await bcrypt.hash(pwd, 10);
  const accounts = [];

  for (const [si, s] of SCHOOLS.entries()) {
    const rows = ROWS.filter((_, i) => i % SCHOOLS.length === si); // moitié des lignes par école
        const school = await School.create({ name: s.name, city: s.city, capacity: s.capacity, code: s.slug.toUpperCase() });
    const schoolId = school._id;

    const users = {};
    for (const role of Object.keys(PASSWORDS)) {
      const email = `${role}@${s.slug}.demo`;
      users[role] = await User.create({ name: `${role} ${s.slug}`, email, password: hashes[role], role, schoolId });
      accounts.push({ ecole: s.name, role, email, motDePasse: PASSWORDS[role] });
    }

    const classes = await Class.insertMany(
      ['7A', '7B', '8A', '8B', '9A', '9B'].map((name) => ({ schoolId, name, level: `${name[0]}ème`, capacity: 40 }))
    );
    const subjects = await Subject.insertMany(SUBJECTS.map((name) => ({ schoolId, name })));

    // Une ligne du CSV = un élève ; répartition par année d'inscription
    const list = [];
    let k = 0;
    YEARS.forEach((year, yi) => {
      const n = yi === YEARS.length - 1 ? rows.length - k : Math.round(rows.length * WEIGHTS[yi]);
      for (let i = 0; i < n; i++, k++) {
        list.push({
          schoolId, classId: pick(classes)._id, firstName: pick(FIRST), lastName: pick(LAST),
          enrollmentYear: year, tuitionFee: 1200, matricule: `${s.slug.slice(0, 3).toUpperCase()}${String(k + 1).padStart(4, '0')}`,
        });
      }
    });
    list[list.length - 1].userId = users.eleve._id;
    list[list.length - 1].parentId = users.parent._id;
    const students = await Student.insertMany(list);

    const absences = [], grades = [], payments = [];
    students.forEach((st, idx) => {
      const row = rows[idx];

      // Absences réelles du CSV (plafonnées à 40), avec dates générées
      for (let i = 0; i < Math.min(row.absences, 40); i++) {
        absences.push({
          schoolId, studentId: st._id,
          date: new Date(2026, rnd(0, 10), rnd(1, 28)), justified: Math.random() < 0.6
        });
      }

      // Notes de Mathématiques réelles (G1, G2, G3) ; autres matières générées autour de la moyenne réelle
      const level = row.g.reduce((a, b) => a + b) / 3;
      for (const sub of subjects) {
        for (let term = 1; term <= 3; term++) {
          const value = sub.name === 'Mathématiques' ? row.g[term - 1] : clamp(level + rnd(-2, 2));
          grades.push({ schoolId, studentId: st._id, subjectId: sub._id, term, value });
        }
      }

      // Paiements générés : 3 tranches par an, certaines impayées en 2026
      for (let y = st.enrollmentYear; y <= 2026; y++) {
        for (let t = 0; t < 3; t++) {
          const unpaid = y === 2026 && t > 0 && Math.random() < 0.35;
          if (!unpaid) payments.push({ schoolId, studentId: st._id, amount: st.tuitionFee / 3, date: new Date(y, [1, 5, 9][t], 10) });
        }
      }
    });
    await Absence.insertMany(absences);
    await Grade.insertMany(grades);
    await Payment.insertMany(payments);
    console.log(`${s.name} : ${students.length} élèves, ${grades.length} notes, ${absences.length} absences, ${payments.length} paiements`);
  }

  console.table(accounts);
  await mongoose.disconnect();
}

seed().catch((e) => { console.error(e); process.exit(1); });