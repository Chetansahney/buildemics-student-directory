/* Seed: 10 sample student profiles (4 Buildemics Researchers), a demo student and an admin. Idempotent. */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";

const prisma = new PrismaClient();

type W = { title: string; summary: string; role?: string; year?: string; link?: string; tags: string[] };
type S = {
  slug: string;
  name: string;
  headline: string;
  bio: string;
  school: string;
  grade: string;
  location: string;
  skills: string[];
  subjects: string[];
  awards?: string[];
  research?: W[];
  projects?: W[];
  links?: { label: string; url: string }[];
  featured?: string; // programme name
  showSchool?: boolean;
};

const students: S[] = [
  {
    slug: "aanya-rao",
    name: "Aanya Rao",
    headline: "Grade 12 student mapping urban heat islands in Bengaluru with satellite data",
    bio: "Aanya studies how land use shapes neighbourhood temperatures. Under a Buildemics PhD mentor in climate science she combined Landsat imagery with ward-level green-cover data to find where heat risk is highest.",
    school: "Lakeview Public School",
    grade: "Grade 12",
    location: "Bengaluru, India",
    skills: ["Python", "Remote Sensing", "QGIS", "Pandas", "Data Visualization", "Scientific Writing"],
    subjects: ["Climate Science", "Geography", "Data Science"],
    awards: ["Best Poster, programme showcase 2026", "State science exhibition finalist 2025"],
    research: [
      {
        title: "Urban Heat Islands and Tree Cover across Bengaluru's 198 Wards",
        summary: "Asked whether tree cover explains land-surface temperature differences between wards. Processed 5 years of Landsat 8 thermal bands and found wards with under 10% canopy ran 3.8°C hotter in April afternoons.",
        role: "Lead researcher",
        year: "2026",
        tags: ["urban heat", "remote sensing", "climate adaptation"],
      },
    ],
    projects: [
      { title: "ShadeMap BLR", summary: "An interactive web map that lets residents see the hottest streets and suggests where to plant trees first.", year: "2026", tags: ["web map", "civic tech"] },
    ],
    featured: "Climate Research Programme, Summer 2026",
  },
  {
    slug: "kabir-mehta",
    name: "Kabir Mehta",
    headline: "Building a low-cost EEG headset to study attention in teenage students",
    bio: "Kabir is interested in how the brain sustains attention. He built an open-source two-channel EEG from an Arduino and tested whether short breaks improve focus during study sessions.",
    school: "Harbour Hill School",
    grade: "Grade 11",
    location: "Mumbai, India",
    skills: ["Arduino", "C++", "Signal Processing", "Python", "Electronics", "Experimental Design"],
    subjects: ["Neuroscience", "Engineering", "Psychology"],
    research: [
      {
        title: "Do Micro-breaks Restore Attention? An EEG Study with 24 Students",
        summary: "Measured alpha/beta power ratios before and after 2-minute breaks in 24 volunteers. Found a small but consistent recovery in beta activity after breaks, with a mentor-guided analysis plan.",
        role: "Lead researcher",
        year: "2026",
        tags: ["EEG", "attention", "cognitive neuroscience"],
      },
    ],
    projects: [{ title: "OpenEEG-2", summary: "A sub-₹3,000 two-channel EEG board with a Python dashboard for live brainwave plots.", year: "2025", tags: ["hardware", "open source"] }],
    awards: ["Regional winner, Young Innovators Challenge 2025"],
    featured: "Neuroscience Research Programme, Spring 2026",
  },
  {
    slug: "meera-iyer",
    name: "Meera Iyer",
    headline: "Using machine learning to detect diabetic retinopathy from smartphone eye photos",
    bio: "Meera works at the intersection of AI and health. With a Buildemics mentor in biomedical engineering, she trained a lightweight image classifier that runs on low-end phones for rural screening camps.",
    school: "Sunrise Vidyalaya",
    grade: "Grade 12",
    location: "Chennai, India",
    skills: ["Python", "PyTorch", "Computer Vision", "Machine Learning", "Literature Review"],
    subjects: ["Medicine", "Computer Science", "Biology"],
    research: [
      {
        title: "Lightweight CNNs for Diabetic Retinopathy Screening on Smartphones",
        summary: "Compared MobileNet and EfficientNet variants on a public fundus dataset, then tested robustness on blurry phone images. A quantised MobileNetV3 kept 89% accuracy while running under 200 ms on a ₹8,000 phone.",
        role: "Lead author",
        year: "2026",
        tags: ["medical imaging", "deep learning", "global health"],
      },
    ],
    awards: ["Paper accepted at a national student research journal (2026)", "District science fair winner 2024"],
    featured: "AI for Health Research Programme, Summer 2026",
  },
  {
    slug: "arjun-nair",
    name: "Arjun Nair",
    headline: "Studying how monsoon variability affects smallholder rice yields in Kerala",
    bio: "Arjun combines climate data with agricultural records to understand risk for small farmers. He interviewed farmers in his district and linked their accounts to 30 years of rainfall data.",
    school: "Riverside Academy",
    grade: "Grade 11",
    location: "Kochi, India",
    skills: ["R", "Statistics", "Survey Design", "Excel", "Data Analysis"],
    subjects: ["Climate Science", "Economics", "Agriculture"],
    research: [
      {
        title: "Rainfall Variability and Rice Yield Risk for Smallholders in Ernakulam",
        summary: "Regressed district rice yields on monsoon onset dates and dry-spell length from 1993–2023. Dry spells longer than 10 days in July explained more yield loss than total rainfall.",
        role: "Researcher",
        year: "2026",
        tags: ["monsoon", "agriculture", "climate risk"],
      },
    ],
    projects: [{ title: "Farmer Rain Diary", summary: "A WhatsApp-based form that lets farmers log rainfall and sowing dates for a village dataset.", tags: ["survey", "community"] }],
    featured: "Climate Research Programme, Summer 2026",
  },
  {
    slug: "zara-khan",
    name: "Zara Khan",
    headline: "Grade 10 coder building accessible study apps for visually impaired students",
    bio: "Zara builds apps that make learning more accessible. Her current project reads textbook diagrams aloud using image captioning.",
    school: "Greenfield International School",
    grade: "Grade 10",
    location: "New Delhi, India",
    skills: ["Flutter", "Dart", "Firebase", "Accessibility", "UI Design"],
    subjects: ["Computer Science", "Education"],
    projects: [
      { title: "SeeDiagram", summary: "Android app that photographs textbook diagrams and narrates them using an image-captioning model. Tested with 12 students at a local school for the blind.", year: "2026", tags: ["accessibility", "AI", "mobile app"] },
      { title: "Inter-school hackathon entry", summary: "Built a speech-first quiz app in 24 hours; placed second of 40 teams.", year: "2025", tags: ["hackathon"] },
    ],
    awards: ["2nd place, inter-school hackathon 2025"],
  },
  {
    slug: "rohan-gupta",
    name: "Rohan Gupta",
    headline: "Exploring exoplanet transit detection with TESS light curves",
    bio: "Rohan is an amateur astronomer who learned Python to analyse NASA TESS data. He is working through planet-candidate light curves to practise transit fitting.",
    school: "Hilltop High School",
    grade: "Grade 11",
    location: "Jaipur, India",
    skills: ["Python", "NumPy", "Astropy", "Data Analysis", "Statistics"],
    subjects: ["Physics", "Astronomy"],
    projects: [
      { title: "Transit Hunter", summary: "Jupyter notebooks that detrend TESS light curves and fit transit models to estimate planet radius.", year: "2026", tags: ["astronomy", "exoplanets", "data science"] },
    ],
    awards: ["Top 1% in a national astronomy olympiad 2025"],
  },
  {
    slug: "ishita-sharma",
    name: "Ishita Sharma",
    headline: "Investigating plastic-degrading bacteria from a Pune landfill",
    bio: "Ishita is curious about microbes that can break down plastics. She isolated bacterial colonies from landfill soil samples and tested their growth on polyethylene film.",
    school: "Banyan Tree School",
    grade: "Grade 12",
    location: "Pune, India",
    skills: ["Microbiology", "Microscopy", "Gel Electrophoresis", "Lab Safety", "Scientific Writing"],
    subjects: ["Biology", "Environmental Science", "Chemistry"],
    research: [
      {
        title: "Screening Landfill Soil Bacteria for Polyethylene Degradation",
        summary: "Cultured 14 isolates on minimal media with LDPE as the only carbon source; three showed measurable film weight loss after 30 days.",
        role: "Student researcher",
        year: "2025",
        tags: ["microbiology", "plastic pollution", "bioremediation"],
      },
    ],
  },
  {
    slug: "vivaan-reddy",
    name: "Vivaan Reddy",
    headline: "Designing a solar-powered water purifier for village schools",
    bio: "Vivaan likes building hardware that solves local problems. His team designed a UV and sand-filter purifier powered by a 40 W solar panel.",
    school: "Meridian School",
    grade: "Grade 10",
    location: "Hyderabad, India",
    skills: ["Fusion 360", "3D Printing", "Arduino", "Electronics", "Prototyping"],
    subjects: ["Engineering", "Environmental Science"],
    projects: [
      { title: "SunSip Purifier", summary: "Solar-powered UV + sand filtration unit producing 60 litres of drinkable water per day; piloted at one government school.", year: "2026", tags: ["water", "solar energy", "hardware"] },
      { title: "Line-Following Robot", summary: "PID-tuned line follower that won the school robotics fest.", year: "2024", tags: ["robotics"] },
    ],
  },
  {
    slug: "sana-fernandes",
    name: "Sana Fernandes",
    headline: "Researching how UPI changed spending habits of college students",
    bio: "Sana is interested in behavioural economics. She surveyed 300 students to see whether instant digital payments increase impulse spending.",
    school: "Coral Bay High School",
    grade: "Grade 12",
    location: "Panaji, India",
    skills: ["Survey Design", "Excel", "Statistics", "Econometrics", "Public Speaking"],
    subjects: ["Economics", "Psychology"],
    research: [
      {
        title: "Tap to Pay, Tap to Spend? UPI and Impulse Purchases among Students",
        summary: "Survey of 300 students across 4 colleges; frequent UPI users reported 22% more unplanned purchases, controlling for allowance size.",
        role: "Lead researcher",
        year: "2026",
        tags: ["behavioural economics", "fintech", "survey"],
      },
    ],
    awards: ["Best Paper, state youth economics conclave 2026"],
  },
  {
    slug: "dev-patel",
    name: "Dev Patel",
    headline: "Training small language models to summarise Gujarati news",
    bio: "Dev experiments with NLP for Indian languages. He fine-tuned a small open model on a self-built dataset of Gujarati news articles and headlines.",
    school: "Northstar Academy",
    grade: "Grade 12",
    location: "Ahmedabad, India",
    skills: ["Python", "NLP", "Hugging Face", "Machine Learning", "Web Scraping"],
    subjects: ["Computer Science", "Linguistics"],
    projects: [
      { title: "GujSum", summary: "Fine-tuned a 1B-parameter model on 20k Gujarati article–headline pairs; ROUGE-L improved from 0.18 to 0.31 over the base model.", year: "2026", tags: ["NLP", "Indian languages", "machine learning"] },
    ],
    showSchool: false, // demonstrates per-field privacy
  },
];

const unusableHash = () => bcrypt.hashSync(randomBytes(24).toString("hex"), 10);

async function main() {
  const now = Date.now();
  for (const [i, s] of students.entries()) {
    const email = `${s.slug}@students.buildemics.test`;
    const data = {
      slug: s.slug,
      consent: true,
      consentAt: new Date(now - (i + 1) * 86400000),
      published: true,
      publishedAt: new Date(now - (i + 1) * 86400000),
      featured: !!s.featured,
      programme: s.featured ?? null,
      name: s.name,
      headline: s.headline,
      bio: s.bio,
      school: s.school,
      grade: s.grade,
      location: s.location,
      contactEmail: email,
      skills: s.skills,
      subjects: s.subjects,
      awards: s.awards ?? [],
      research: (s.research ?? []) as Prisma.InputJsonValue,
      projects: (s.projects ?? []) as Prisma.InputJsonValue,
      links: (s.links ?? []) as Prisma.InputJsonValue,
      showSchool: s.showSchool ?? true,
      showEmail: false,
      aiSource: "seed",
    };
    await prisma.user.upsert({
      where: { email },
      update: { profile: { update: data } },
      create: { email, passwordHash: unusableHash(), profile: { create: data } },
    });
  }

  const demoPass = process.env.SEED_DEMO_PASSWORD || "demo-student-2026";
  const adminPass = process.env.SEED_ADMIN_PASSWORD || "demo-admin-2026";
  await prisma.user.upsert({
    where: { email: "demo@buildemics.test" },
    update: { passwordHash: bcrypt.hashSync(demoPass, 10) },
    create: { email: "demo@buildemics.test", passwordHash: bcrypt.hashSync(demoPass, 10), profile: { create: { slug: "student-demo0001", contactEmail: "demo@buildemics.test" } } },
  });
  await prisma.user.upsert({
    where: { email: "admin@buildemics.test" },
    update: { isAdmin: true, passwordHash: bcrypt.hashSync(adminPass, 10) },
    create: { email: "admin@buildemics.test", isAdmin: true, passwordHash: bcrypt.hashSync(adminPass, 10), profile: { create: { slug: "student-admin001" } } },
  });
  console.log(`Seeded ${students.length} students + demo + admin.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
