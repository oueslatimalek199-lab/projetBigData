require('dotenv').config();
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

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([School, User, Class, Subject, Student, Grade, Absence, Payment].map((M) => M.deleteMany({})));

  const hashes = {};
  for (const [role, pwd] of Object.entries(PASSWORDS)) hashes[role] = await bcrypt.hash(pwd, 10);
  const accounts = [];

  for (const s of SCHOOLS) {
    const school = await School.create({ name: s.name, city: s.city, capacity: s.capacity });
    const schoolId = school._id;

    // 1) Les 6 comptes de démo
    const users = {};
    for (const role of Object.keys(PASSWORDS)) {
      const email = `${role}@${s.slug}.demo`;
      users[role] = await User.create({ name: `${role} ${s.slug}`, email, password: hashes[role], role, schoolId });
      accounts.push({ ecole: s.name, role, email, motDePasse: PASSWORDS[role] });
    }

    // 2) Classes et matières
    const classes = await Class.insertMany(
      ['7A', '7B', '8A', '8B', '9A', '9B'].map((name) => ({ schoolId, name, level: `${name[0]}ème`, capacity: 40 }))
    );
    const subjects = await Subject.insertMany(SUBJECTS.map((name) => ({ schoolId, name })));

    // 3) Élèves sur 5 ans, avec croissance de 10 % par an
    const list = [];
    let count = 40;
    for (const year of YEARS) {
      for (let i = 0; i < count; i++) {
        list.push({
          schoolId, classId: pick(classes)._id, firstName: pick(FIRST), lastName: pick(LAST),
          enrollmentYear: year, tuitionFee: 1200
        });
      }
      count = Math.round(count * 1.1);
    }
    // Le dernier élève est lié aux comptes de démo "eleve" et "parent"
    list[list.length - 1].userId = users.eleve._id;
    list[list.length - 1].parentId = users.parent._id;
    const students = await Student.insertMany(list);

    // 4) Absences, notes (liées aux absences) et paiements
    const absences = [], grades = [], payments = [];
    for (const st of students) {
      const nbAbs = rnd(0, 25);
      for (let i = 0; i < nbAbs; i++) {
        absences.push({
          schoolId, studentId: st._id,
          date: new Date(2026, rnd(0, 10), rnd(1, 28)), justified: Math.random() < 0.6
        });
      }
      // Plus un élève s'absente, plus son niveau baisse
      const level = Math.max(4, Math.min(19, 14 - nbAbs * 0.25 + rnd(-3, 3)));
      for (const sub of subjects) {
        for (let term = 1; term <= 3; term++) {
          const value = Math.max(0, Math.min(20, Math.round((level + rnd(-2, 2)) * 10) / 10));
          grades.push({ schoolId, studentId: st._id, subjectId: sub._id, term, value });
        }
      }
      // 3 tranches par an depuis l'inscription, certaines impayées en 2026
      for (let y = st.enrollmentYear; y <= 2026; y++) {
        for (let t = 0; t < 3; t++) {
          const unpaid = y === 2026 && t > 0 && Math.random() < 0.35;
          if (!unpaid) {
            payments.push({ schoolId, studentId: st._id, amount: st.tuitionFee / 3, date: new Date(y, [1, 5, 9][t], 10) });
          }
        }
      }
    }
    await Absence.insertMany(absences);
    await Grade.insertMany(grades);
    await Payment.insertMany(payments);
    console.log(`${s.name} : ${students.length} élèves, ${grades.length} notes, ${absences.length} absences, ${payments.length} paiements`);
  }

  console.table(accounts);   // à copier dans le fichier Word
  await mongoose.disconnect();
}

seed().catch((e) => { console.error(e); process.exit(1); });