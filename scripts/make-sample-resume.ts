/* Generates public/sample-resume.pdf: a deliberately messy, fictional resume for demos. */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { writeFileSync } from "node:fs";

const lines: [string, number, boolean?][] = [
  ["PRIYA  MENON", 20, true],
  ["priya.menon@example.com  |  +91 98xxx xxxxx  |  Bengaluru", 10],
  ["Class XI (Science, PCMB)   --   Greenwood Valley School, Bengaluru     2025 - present", 10],
  ["", 10],
  ["OBJECTIVE", 12, true],
  ["curious student who loves biology + coding. want to use data to understand air pollution & health", 10],
  ["", 10],
  ["RESEARCH", 12, true],
  ["Air quality and asthma visits near schools (2026)  - mentored project", 10],
  ["  * collected PM2.5 readings from 6 low cost sensors placed outside schools for 8 weeks", 10],
  ["  * matched with clinic data on childrens asthma visits; found visits rose ~18% in weeks with PM2.5 > 60", 10],
  ["  * wrote 12 page report, presented poster at school science week", 10],
  ["", 10],
  ["PROJECTS", 12, true],
  ["AirBuddy sensor - built ESP32 + PMS5003 particulate sensor, logs to Google Sheets every 5 min", 10],
  ["Plant Doctor app :  python + tensorflow lite model that spots leaf disease in tomato plants (91% acc on PlantVillage)", 10],
  ["", 10],
  ["SKILLS", 12, true],
  ["Python, pandas, matplotlib , Arduino/ESP32, TensorFlow Lite, Excel, basic statistics, lit review", 10],
  ["", 10],
  ["ACHIEVEMENTS", 12, true],
  ["- Silver, school science olympiad 2025", 10],
  ["- Selected for district young scientist camp 2026", 10],
  ["", 10],
  ["ACTIVITIES", 12, true],
  ["Eco club secretary ; volunteer @ local library reading program", 10],
];

async function main() {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let y = 790;
  for (const [text, size, isBold] of lines) {
    page.drawText(text, { x: 50, y, size, font: isBold ? bold : font, color: rgb(0.1, 0.1, 0.1) });
    y -= size + 8;
  }
  writeFileSync("public/sample-resume.pdf", await pdf.save());
  console.log("wrote public/sample-resume.pdf");
}
main();
