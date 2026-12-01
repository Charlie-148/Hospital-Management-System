import mongoose from "mongoose";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

const ATLAS_BASE = process.env.MONGODB_BASE_URI || "mongodb+srv://suryansh9088_db_user:13e4SgdTP5Pcjdri@cluster0.mnd7c5i.mongodb.net";
const AUTH_URI = `${ATLAS_BASE}/auth-db?retryWrites=true&w=majority`;
const DOCTOR_URI = `${ATLAS_BASE}/doctor-db?retryWrites=true&w=majority`;
const PATIENT_URI = `${ATLAS_BASE}/patient-db?retryWrites=true&w=majority`;
const APPT_URI = `${ATLAS_BASE}/appointment-db?retryWrites=true&w=majority`;
const PRESCRIPTION_URI = `${ATLAS_BASE}/prescription-db?retryWrites=true&w=majority`;
const MED_RECORD_URI = `${ATLAS_BASE}/medical-record-db?retryWrites=true&w=majority`;

const BCRYPT_ROUNDS = 10;
const COMMON_PASSWORD = "HmsPassword123!";

// 100 Realistic Hospital Medications
const MEDICINES_DATA = [
  { name: "Paracetamol", genericName: "Acetaminophen", category: "Analgesic / Antipyretic", form: "Tablet", strength: "500mg", price: 15, stock: 1200 },
  { name: "Dolo 650", genericName: "Paracetamol", category: "Analgesic / Antipyretic", form: "Tablet", strength: "650mg", price: 30, stock: 950 },
  { name: "Amoxicillin", genericName: "Amoxicillin", category: "Antibiotic", form: "Capsule", strength: "500mg", price: 85, stock: 450 },
  { name: "Augmentin 625 Duo", genericName: "Amoxicillin + Clavulanic Acid", category: "Antibiotic", form: "Tablet", strength: "625mg", price: 210, stock: 380 },
  { name: "Azithromycin", genericName: "Azithromycin", category: "Antibiotic (Macrolide)", form: "Tablet", strength: "500mg", price: 125, stock: 320 },
  { name: "Ciprofloxacin", genericName: "Ciprofloxacin", category: "Antibiotic (Fluoroquinolone)", form: "Tablet", strength: "500mg", price: 75, stock: 410 },
  { name: "Cefixime", genericName: "Cefixime", category: "Antibiotic (Cephalosporin)", form: "Tablet", strength: "200mg", price: 110, stock: 290 },
  { name: "Levofloxacin", genericName: "Levofloxacin", category: "Antibiotic", form: "Tablet", strength: "500mg", price: 95, stock: 260 },
  { name: "Metronidazole", genericName: "Metronidazole", category: "Antimicrobial / Antiprotozoal", form: "Tablet", strength: "400mg", price: 25, stock: 600 },
  { name: "Doxycycline", genericName: "Doxycycline Hyclate", category: "Antibiotic (Tetracycline)", form: "Capsule", strength: "100mg", price: 45, stock: 340 },
  
  { name: "Metformin", genericName: "Metformin Hydrochloride", category: "Antidiabetic", form: "Tablet", strength: "500mg", price: 35, stock: 800 },
  { name: "Metformin ER", genericName: "Metformin Extended Release", category: "Antidiabetic", form: "Tablet", strength: "1000mg", price: 55, stock: 650 },
  { name: "Glimepiride", genericName: "Glimepiride", category: "Antidiabetic (Sulfonylurea)", form: "Tablet", strength: "2mg", price: 45, stock: 520 },
  { name: "Sitagliptin", genericName: "Sitagliptin", category: "Antidiabetic (DPP-4 Inhibitor)", form: "Tablet", strength: "100mg", price: 180, stock: 310 },
  { name: "Dapagliflozin", genericName: "Dapagliflozin", category: "Antidiabetic (SGLT2 Inhibitor)", form: "Tablet", strength: "10mg", price: 220, stock: 270 },
  { name: "Human Insulin (Regular)", genericName: "Regular Insulin", category: "Antidiabetic (Insulin)", form: "Vial", strength: "100 IU/mL", price: 190, stock: 150 },
  { name: "Insulin Glargine", genericName: "Glargine", category: "Antidiabetic (Long-Acting Insulin)", form: "Cartridge", strength: "100 IU/mL", price: 650, stock: 110 },
  { name: "Vildagliptin", genericName: "Vildagliptin", category: "Antidiabetic", form: "Tablet", strength: "50mg", price: 140, stock: 330 },
  { name: "Teneligliptin", genericName: "Teneligliptin", category: "Antidiabetic", form: "Tablet", strength: "20mg", price: 90, stock: 420 },
  { name: "Pioglitazone", genericName: "Pioglitazone", category: "Antidiabetic (Thiazolidinedione)", form: "Tablet", strength: "15mg", price: 60, stock: 280 },

  { name: "Amlodipine", genericName: "Amlodipine Besylate", category: "Antihypertensive (CCB)", form: "Tablet", strength: "5mg", price: 30, stock: 750 },
  { name: "Telmisartan", genericName: "Telmisartan", category: "Antihypertensive (ARB)", form: "Tablet", strength: "40mg", price: 65, stock: 820 },
  { name: "Telmisartan-H", genericName: "Telmisartan + Hydrochlorothiazide", category: "Antihypertensive", form: "Tablet", strength: "40/12.5mg", price: 85, stock: 490 },
  { name: "Losartan Potassium", genericName: "Losartan", category: "Antihypertensive (ARB)", form: "Tablet", strength: "50mg", price: 50, stock: 580 },
  { name: "Enalapril", genericName: "Enalapril Maleate", category: "Antihypertensive (ACE Inhibitor)", form: "Tablet", strength: "5mg", price: 40, stock: 430 },
  { name: "Ramipril", genericName: "Ramipril", category: "Antihypertensive (ACE Inhibitor)", form: "Capsule", strength: "2.5mg", price: 55, stock: 460 },
  { name: "Atenolol", genericName: "Atenolol", category: "Beta Blocker", form: "Tablet", strength: "50mg", price: 28, stock: 510 },
  { name: "Metoprolol Succinate", genericName: "Metoprolol Extended Release", category: "Beta Blocker", form: "Tablet", strength: "50mg", price: 72, stock: 480 },
  { name: "Bisoprolol", genericName: "Bisoprolol Fumarate", category: "Beta Blocker", form: "Tablet", strength: "5mg", price: 68, stock: 360 },
  { name: "Clonidine", genericName: "Clonidine", category: "Centrally Acting Antihypertensive", form: "Tablet", strength: "100mcg", price: 32, stock: 220 },

  { name: "Atorvastatin", genericName: "Atorvastatin Calcium", category: "Lipid Lowering (Statin)", form: "Tablet", strength: "20mg", price: 95, stock: 710 },
  { name: "Rosuvastatin", genericName: "Rosuvastatin Calcium", category: "Lipid Lowering (Statin)", form: "Tablet", strength: "10mg", price: 115, stock: 620 },
  { name: "Fenofibrate", genericName: "Fenofibrate Micronized", category: "Lipid Lowering (Fibrate)", form: "Tablet", strength: "145mg", price: 130, stock: 240 },
  { name: "Ezetimibe", genericName: "Ezetimibe", category: "Cholesterol Absorption Inhibitor", form: "Tablet", strength: "10mg", price: 160, stock: 190 },
  { name: "Aspirin (Ecosprin)", genericName: "Acetylsalicylic Acid", category: "Antiplatelet", form: "Tablet", strength: "75mg", price: 12, stock: 1100 },
  { name: "Clopidogrel", genericName: "Clopidogrel Bisulfate", category: "Antiplatelet", form: "Tablet", strength: "75mg", price: 85, stock: 540 },
  { name: "Digoxin", genericName: "Digoxin", category: "Cardiac Glycoside", form: "Tablet", strength: "0.25mg", price: 20, stock: 180 },
  { name: "Nitroglycerin Spray", genericName: "Glyceryl Trinitrate", category: "Antianginal Nitrate", form: "Sublingual Spray", strength: "0.4mg/dose", price: 310, stock: 130 },
  { name: "Sorbitrate", genericName: "Isosorbide Dinitrate", category: "Antianginal Nitrate", form: "Tablet", strength: "10mg", price: 22, stock: 300 },
  { name: "Spironolactone", genericName: "Spironolactone", category: "Potassium-Sparing Diuretic", form: "Tablet", strength: "25mg", price: 48, stock: 270 },
  { name: "Furosemide (Lasix)", genericName: "Furosemide", category: "Loop Diuretic", form: "Tablet", strength: "40mg", price: 18, stock: 680 },
  { name: "Torsemide", genericName: "Torsemide", category: "Loop Diuretic", form: "Tablet", strength: "10mg", price: 52, stock: 390 },

  { name: "Pantoprazole", genericName: "Pantoprazole Sodium", category: "Antacid (PPI)", form: "Tablet", strength: "40mg", price: 70, stock: 920 },
  { name: "Pan-D", genericName: "Pantoprazole + Domperidone", category: "Antacid + Antiemetic", form: "Capsule", strength: "40/30mg", price: 125, stock: 780 },
  { name: "Omeprazole", genericName: "Omeprazole", category: "Antacid (PPI)", form: "Capsule", strength: "20mg", price: 42, stock: 640 },
  { name: "Rabeprazole", genericName: "Rabeprazole Sodium", category: "Antacid (PPI)", form: "Tablet", strength: "20mg", price: 80, stock: 530 },
  { name: "Esomeprazole", genericName: "Esomeprazole Magnesium", category: "Antacid (PPI)", form: "Tablet", strength: "40mg", price: 95, stock: 470 },
  { name: "Ranitidine", genericName: "Ranitidine Hydrochloride", category: "H2 Blocker", form: "Tablet", strength: "150mg", price: 24, stock: 350 },
  { name: "Sucralfate Suspension", genericName: "Sucralfate", category: "Mucosal Protectant", form: "Syrup", strength: "1000mg/10mL", price: 165, stock: 210 },
  { name: "Ondansetron (Emeset)", genericName: "Ondansetron", category: "Antiemetic", form: "Tablet", strength: "4mg", price: 38, stock: 560 },
  { name: "Domperidone", genericName: "Domperidone", category: "Prokinetic / Antiemetic", form: "Tablet", strength: "10mg", price: 30, stock: 490 },
  { name: "Lactulose Solution", genericName: "Lactulose", category: "Osmotic Laxative", form: "Syrup", strength: "10g/15mL", price: 195, stock: 260 },
  { name: "ORS Sachet", genericName: "Oral Rehydration Salts (WHO Formula)", category: "Electrolyte Replenisher", form: "Powder", strength: "20.5g", price: 22, stock: 1500 },

  { name: "Ibuprofen", genericName: "Ibuprofen", category: "NSAID", form: "Tablet", strength: "400mg", price: 28, stock: 720 },
  { name: "Aceclofenac + Paracetamol (Zerodol-P)", genericName: "Aceclofenac + Paracetamol", category: "NSAID Analgesic", form: "Tablet", strength: "100/325mg", price: 65, stock: 830 },
  { name: "Diclofenac Gel", genericName: "Diclofenac Diethylamine", category: "Topical NSAID", form: "Gel", strength: "1.16% w/w", price: 95, stock: 380 },
  { name: "Tramadol", genericName: "Tramadol Hydrochloride", category: "Opioid Analgesic", form: "Capsule", strength: "50mg", price: 85, stock: 190 },
  { name: "Ketorolac", genericName: "Ketorolac Tromethamine", category: "NSAID", form: "Tablet", strength: "10mg", price: 48, stock: 240 },
  { name: "Pregabalin", genericName: "Pregabalin", category: "Neuropathic Pain Agent", form: "Capsule", strength: "75mg", price: 145, stock: 310 },
  { name: "Gabapentin", genericName: "Gabapentin", category: "Anticonvulsant / Neuropathic Pain", form: "Capsule", strength: "300mg", price: 120, stock: 280 },
  { name: "Baclofen", genericName: "Baclofen", category: "Muscle Relaxant", form: "Tablet", strength: "10mg", price: 75, stock: 220 },
  { name: "Thiocolchicoside", genericName: "Thiocolchicoside", category: "Muscle Relaxant", form: "Capsule", strength: "4mg", price: 165, stock: 340 },

  { name: "Levocetirizine", genericName: "Levocetirizine Dihydrochloride", category: "Antihistamine", form: "Tablet", strength: "5mg", price: 42, stock: 890 },
  { name: "Cetirizine (Cetzine)", genericName: "Cetirizine Hydrochloride", category: "Antihistamine", form: "Tablet", strength: "10mg", price: 28, stock: 950 },
  { name: "Montelukast + Levocetirizine (Montair-LC)", genericName: "Montelukast + Levocetirizine", category: "Antiallergic / Antiasthmatic", form: "Tablet", strength: "10/5mg", price: 155, stock: 720 },
  { name: "Fexofenadine (Allegra)", genericName: "Fexofenadine Hydrochloride", category: "Antihistamine", form: "Tablet", strength: "120mg", price: 140, stock: 460 },
  { name: "Salbutamol Inhaler (Asthalin)", genericName: "Salbutamol", category: "Bronchodilator (SABA)", form: "Inhaler", strength: "100mcg/puff", price: 135, stock: 320 },
  { name: "Budesonide Inhaler (Budecort)", genericName: "Budesonide", category: "Inhaled Corticosteroid", form: "Inhaler", strength: "200mcg/puff", price: 290, stock: 210 },
  { name: "Formoterol + Budesonide (Foracort)", genericName: "Formoterol + Budesonide", category: "LABA + Corticosteroid Inhaler", form: "Inhaler", strength: "200mcg/dose", price: 380, stock: 260 },
  { name: "Ambroxol Syrup", genericName: "Ambroxol Hydrochloride", category: "Mucolytic Expectorant", form: "Syrup", strength: "30mg/5mL", price: 85, stock: 430 },
  { name: "Dextromethorphan Syrup (Ascoril-D)", genericName: "Dextromethorphan HBr", category: "Antitussive (Cough Suppressant)", form: "Syrup", strength: "10mg/5mL", price: 110, stock: 510 },
  { name: "Levosalbutamol Respules", genericName: "Levosalbutamol", category: "Nebulizer Solution", form: "Respule", strength: "0.63mg/2.5mL", price: 28, stock: 600 },

  { name: "Prednisolone", genericName: "Prednisolone", category: "Corticosteroid", form: "Tablet", strength: "10mg", price: 32, stock: 440 },
  { name: "Dexamethasone", genericName: "Dexamethasone Sodium Phosphate", category: "Corticosteroid", form: "Tablet", strength: "0.5mg", price: 15, stock: 620 },
  { name: "Methylprednisolone", genericName: "Methylprednisolone", category: "Corticosteroid", form: "Tablet", strength: "16mg", price: 125, stock: 210 },
  { name: "Betamethasone Dipropionate", genericName: "Betamethasone", category: "Topical Steroid", form: "Cream", strength: "0.05% w/w", price: 65, stock: 340 },
  { name: "Clobetasol Propionate", genericName: "Clobetasol", category: "Potent Topical Corticosteroid", form: "Ointment", strength: "0.05% w/w", price: 115, stock: 270 },
  { name: "Fusidic Acid Cream", genericName: "Fusidic Acid", category: "Topical Antibacterial", form: "Cream", strength: "2% w/w", price: 145, stock: 310 },
  { name: "Mupirocin Ointment (T-Bact)", genericName: "Mupirocin", category: "Topical Antibiotic", form: "Ointment", strength: "2% w/w", price: 135, stock: 360 },
  { name: "Clotrimazole Cream", genericName: "Clotrimazole", category: "Antifungal", form: "Cream", strength: "1% w/w", price: 55, stock: 490 },
  { name: "Fluconazole", genericName: "Fluconazole", category: "Antifungal (Azole)", form: "Tablet", strength: "150mg", price: 40, stock: 380 },
  { name: "Itraconazole", genericName: "Itraconazole", category: "Antifungal", form: "Capsule", strength: "100mg", price: 175, stock: 290 },

  { name: "Thyroxine (Thyronorm)", genericName: "Levothyroxine Sodium", category: "Thyroid Hormone", form: "Tablet", strength: "50mcg", price: 130, stock: 750 },
  { name: "Thyroxine 100mcg", genericName: "Levothyroxine Sodium", category: "Thyroid Hormone", form: "Tablet", strength: "100mcg", price: 155, stock: 610 },
  { name: "Carbimazole (Neo-Mercazole)", genericName: "Carbimazole", category: "Antithyroid Agent", form: "Tablet", strength: "5mg", price: 90, stock: 170 },
  { name: "Calcium Carbonate + Vit D3 (Shelcal 500)", genericName: "Calcium + Cholecalciferol", category: "Mineral Supplement", form: "Tablet", strength: "500mg/250IU", price: 120, stock: 880 },
  { name: "Vitamin D3 (Calcirol Sachet)", genericName: "Cholecalciferol", category: "Vitamin D Supplement", form: "Granules", strength: "60,000 IU", price: 45, stock: 920 },
  { name: "Vitamin B Complex (Becosules)", genericName: "B-Complex + Vitamin C", category: "Multivitamin", form: "Capsule", strength: "Therapeutic", price: 48, stock: 1100 },
  { name: "Iron & Folic Acid (Autrin)", genericName: "Ferrous Fumarate + Folic Acid", category: "Hematinic", form: "Capsule", strength: "100/1.5mg", price: 110, stock: 580 },
  { name: "Zincovit", genericName: "Multivitamin + Multimineral + Zinc", category: "Nutritional Supplement", form: "Tablet", strength: "Standard", price: 95, stock: 740 },
  { name: "Methylcobalamin (Neurobion Forte)", genericName: "Vitamin B12 + B6 + B1", category: "Neurological Vitamin Supplement", form: "Tablet", strength: "Standard", price: 38, stock: 960 },
  { name: "Folic Acid", genericName: "Folic Acid", category: "B-Vitamin Supplement", form: "Tablet", strength: "5mg", price: 18, stock: 830 },

  { name: "Alprazolam", genericName: "Alprazolam", category: "Anxiolytic (Benzodiazepine)", form: "Tablet", strength: "0.25mg", price: 25, stock: 210 },
  { name: "Clonazepam", genericName: "Clonazepam", category: "Anticonvulsant / Anxiolytic", form: "Tablet", strength: "0.5mg", price: 45, stock: 260 },
  { name: "Escitalopram", genericName: "Escitalopram Oxalate", category: "Antidepressant (SSRI)", form: "Tablet", strength: "10mg", price: 85, stock: 320 },
  { name: "Sertraline", genericName: "Sertraline Hydrochloride", category: "Antidepressant (SSRI)", form: "Tablet", strength: "50mg", price: 110, stock: 270 },
  { name: "Zolpidem", genericName: "Zolpidem Tartrate", category: "Hypnotic / Sedative", form: "Tablet", strength: "10mg", price: 78, stock: 160 },
  { name: "Ciprofloxacin Eye Drops (Ciplox)", genericName: "Ciprofloxacin Ophthalmic", category: "Ophthalmic Antibiotic", form: "Eye Drops", strength: "0.3% w/v", price: 28, stock: 410 },
  { name: "Carboxymethylcellulose Eye Drops (Refresh Tears)", genericName: "Carboxymethylcellulose", category: "Artificial Tears / Lubricant", form: "Eye Drops", strength: "0.5% w/v", price: 145, stock: 390 },
  { name: "Ofloxacin Ear Drops", genericName: "Ofloxacin Otic", category: "Otic Antibiotic", form: "Ear Drops", strength: "0.3% w/v", price: 45, stock: 320 },
  { name: "Xylometazoline Nasal Drops (Otrivin)", genericName: "Xylometazoline Hydrochloride", category: "Nasal Decongestant", form: "Nasal Drops", strength: "0.1% w/v", price: 75, stock: 580 },
  { name: "Normal Saline IV Fluid (0.9% NS)", genericName: "Sodium Chloride IV Infusion", category: "Intravenous Fluid", form: "IV Bottle", strength: "500mL", price: 42, stock: 450 }
];

// 15 Medical Doctor Profiles to Seed
const NEW_DOCTORS_SPECS = [
  { dept: "Emergency Medicine", spec: "Emergency Medicine Specialist", qual: "MBBS, MD (Emergency Medicine), FEM", exp: 8 },
  { dept: "Trauma Care", spec: "Trauma Surgeon", qual: "MBBS, MS (General Surgery), Fellowship in Trauma", exp: 12 },
  { dept: "Critical Care", spec: "Intensivist / Critical Care Specialist", qual: "MBBS, MD, IDCCM (Critical Care)", exp: 14 },
  { dept: "Anesthesiology", spec: "Consultant Anesthesiologist", qual: "MBBS, MD (Anesthesiology)", exp: 10 },
  { dept: "Nephrology", spec: "Consultant Nephrologist", qual: "MBBS, MD, DM (Nephrology)", exp: 16 },
  { dept: "Oncology", spec: "Medical Oncologist", qual: "MBBS, MD, DM (Medical Oncology), ESMO", exp: 15 },
  { dept: "Plastic Surgery", spec: "Plastic & Reconstructive Surgeon", qual: "MBBS, MS, MCh (Plastic Surgery)", exp: 11 },
  { dept: "Geriatrics", spec: "Geriatric Medicine Specialist", qual: "MBBS, MD (Geriatric Medicine)", exp: 13 },
  { dept: "Vascular Surgery", spec: "Peripheral Vascular Surgeon", qual: "MBBS, MS, MCh (Vascular Surgery)", exp: 9 },
  { dept: "Psychiatry", spec: "Neuropsychiatrist", qual: "MBBS, MD (Psychiatry), DPM", exp: 17 },
  { dept: "Pathology", spec: "Consultant Clinical Pathologist", qual: "MBBS, MD (Pathology)", exp: 18 },
  { dept: "Radiology", spec: "Diagnostic Radiologist", qual: "MBBS, MD (Radiodiagnosis)", exp: 7 },
  { dept: "Nuclear Medicine", spec: "Nuclear Medicine Physician", qual: "MBBS, DRM, DNB (Nuclear Medicine)", exp: 12 },
  { dept: "Sports Medicine", spec: "Sports Medicine & Rehabilitation Specialist", qual: "MBBS, MD (PMR), Dip Sports Med", exp: 9 },
  { dept: "Infectious Diseases", spec: "Infectious Disease Specialist", qual: "MBBS, MD, DM (Infectious Diseases)", exp: 14 },
];

const DOCTOR_FIRST_NAMES = [
  "Rohan", "Meera", "Vikram", "Shalini", "Aditya", "Geeta", "Arjun", "Kavita", "Siddharth", "Sunita", "Deepak", "Anuradha", "Naveen", "Smita", "Rajesh"
];
const DOCTOR_LAST_NAMES = [
  "Sengupta", "Chawla", "Bhardwaj", "Aggarwal", "Kashyap", "Trivedi", "Somani", "Bansal", "Mahajan", "Saxena", "Bhatia", "Singhania", "Puri", "Malhotra", "Goel"
];

// Nurse Departments and Shifts
const NURSE_DEPTS = ["Intensive Care Unit (ICU)", "Emergency Room (ER)", "Pediatric Ward", "Surgical Ward", "Cardiology Ward", "Operation Theatre (OT)", "Maternity & Labor", "Post-Op Recovery"];
const NURSE_SHIFTS = ["Morning (07:00 - 15:30)", "Evening (15:00 - 23:30)", "Night (23:00 - 07:30)"];
const NURSE_FIRST_NAMES = [
  "Sunita", "Anita", "Pooja", "Deepa", "Rekha", "Renu", "Shweta", "Sneha", "Komal", "Divya",
  "Priyanka", "Anjali", "Sushma", "Geetanjali", "Archana", "Mamta", "Usha", "Manju", "Savita", "Neelam",
  "Ritu", "Alka", "Seema", "Kamla", "Sarita", "Bimla", "Kusum", "Chitra", "Radhika", "Monika",
  "Payal", "Garima", "Varsha", "Jyotsna", "Bhawna", "Shipra", "Swati", "Rashmi", "Madhu", "Preeti",
  "Simran", "Tanya", "Akanksha", "Richa", "Sonal", "Pallavi", "Nupur", "Tanvi", "Vandana", "Meenakshi"
];
const NURSE_LAST_NAMES = [
  "Sharma", "Verma", "Gupta", "Yadav", "Patel", "Singh", "Joshi", "Mishra", "Pandey", "Shukla",
  "Tiwari", "Dubey", "Chauhan", "Rawat", "Bisht", "Negi", "Thakur", "Rathore", "Bhatt", "Upadhyay"
];

// Patient Name Pools
const PAT_FIRST_NAMES = [
  "Amit", "Sumit", "Rahul", "Gaurav", "Nitin", "Sachin", "Mohit", "Pankaj", "Vikas", "Manoj",
  "Suresh", "Ramesh", "Dinesh", "Mahesh", "Mukesh", "Sunil", "Anil", "Sanjay", "Ajay", "Vijay",
  "Pooja", "Neha", "Swati", "Kavita", "Suman", "Geeta", "Seema", "Rekha", "Anita", "Sunita",
  "Karan", "Kunal", "Harsh", "Aman", "Rishi", "Mayank", "Abhishek", "Prateek", "Saurabh", "Tarun",
  "Shikha", "Ritu", "Komal", "Divya", "Monika", "Richa", "Preeti", "Payal", "Garima", "Nidhi"
];
const PAT_LAST_NAMES = [
  "Kapoor", "Malhotra", "Khanna", "Bhatia", "Arora", "Suri", "Sood", "Mehra", "Chopra", "Dhawan",
  "Kohli", "Nayyar", "Bedi", "Anand", "Sahni", "Wadhwa", "Trehan", "Talwar", "Bhasin", "Tandon",
  "Vaid", "Nanda", "Ghai", "Madan", "Grover", "Chadha", "Bahl", "Sarin", "Khurana", "Marwah"
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDERS = ["MALE", "FEMALE", "OTHER"];
const DIAGNOSES_POOL = [
  { diagnosis: "Acute Upper Respiratory Tract Infection", symptoms: "Fever, rhinorrhea, sore throat, dry cough", treatment: "Symptomatic treatment, steam inhalation, hydration, antihistamines" },
  { diagnosis: "Stage 1 Essential Hypertension", symptoms: "Occasional morning headache, mild palpitations, BP 148/92 mmHg", treatment: "Lifestyle modification, low sodium diet, Telmisartan 40mg once daily" },
  { diagnosis: "Type 2 Diabetes Mellitus with Mild Neuropathy", symptoms: "Polyuria, mild numbness in toes, fasting blood sugar 168 mg/dL", treatment: "Metformin 500mg BD after meals, B-complex supplementation, dietary counseling" },
  { diagnosis: "Acute Gastroenteritis with Mild Dehydration", symptoms: "Watery diarrhea, abdominal cramps, nausea, low-grade fever", treatment: "Oral rehydration solution (ORS), Probiotics, light diet, rest" },
  { diagnosis: "Bilateral Osteoarthritis Knee (Grade 2)", symptoms: "Knee pain worse on climbing stairs, joint stiffness in morning, crepitus", treatment: "Physiotherapy, quadriceps strengthening, hot fomentation, PRN analgesics" },
  { diagnosis: "Chronic Allergic Rhinitis with Sinusitis", symptoms: "Nasal congestion, facial pressure, sneezing bouts, post-nasal drip", treatment: "Nasal saline rinse, Fluticasone nasal spray, Levocetirizine at bedtime" },
  { diagnosis: "Gastroesophageal Reflux Disease (GERD) with Mild Gastritis", symptoms: "Retrosternal heartburn, acid regurgitation, post-prandial fullness", treatment: "Pantoprazole 40mg before breakfast, small frequent meals, avoid late dinners" },
  { diagnosis: "Bronchial Asthma - Mild Persistent Exacerbation", symptoms: "Wheezing, shortness of breath on exertion, nocturnal cough", treatment: "Budesonide + Formoterol inhaler twice daily, avoid dust/allergens" },
  { diagnosis: "Iron Deficiency Anemia", symptoms: "Generalized fatigue, pallor, exertional shortness of breath, Hb 9.2 g/dL", treatment: "Oral iron supplements with Vitamin C, iron-rich diet, follow-up Hb in 4 weeks" },
  { diagnosis: "Tension-type Headache", symptoms: "Band-like bilateral head pressure, neck muscle tightness, aggravated by stress", treatment: "Stress management, posture correction, Paracetamol PRN, sleep hygiene" },
  { diagnosis: "Lumbar Spondylosis with Muscle Spasm", symptoms: "Low back pain radiating to gluteal region, restricted spine flexion", treatment: "Core strengthening physiotherapy, ergonomic lumbar support, muscle relaxant" },
  { diagnosis: "Urinary Tract Infection (Uncomplicated E. coli)", symptoms: "Dysuria, urinary frequency, suprapubic discomfort, microscopic pyuria", treatment: "Cefixime 200mg BD for 5 days, alkalinizing syrup, increased water intake" }
];

async function generateHospitalDataset() {
  console.log("==================================================================");
  console.log("     HOSPITAL MANAGEMENT SYSTEM - LARGE CLOUD DATA GENERATOR      ");
  console.log("==================================================================\n");

  const authConn = await mongoose.createConnection(AUTH_URI).asPromise();
  const docConn = await mongoose.createConnection(DOCTOR_URI).asPromise();
  const patConn = await mongoose.createConnection(PATIENT_URI).asPromise();
  const apptConn = await mongoose.createConnection(APPT_URI).asPromise();
  const rxConn = await mongoose.createConnection(PRESCRIPTION_URI).asPromise();
  const medConn = await mongoose.createConnection(MED_RECORD_URI).asPromise();

  console.log("✓ Connected to all 6 microservice databases on MongoDB Atlas.");

  const hashedPassword = await bcrypt.hash(COMMON_PASSWORD, BCRYPT_ROUNDS);

  // ---------------------------------------------------------------------------
  // 1. SEED 100 MEDICINES INTO prescription-db AND medical-record-db
  // ---------------------------------------------------------------------------
  console.log("\n💊 [1/6] Seeding 100 Hospital Medicines into Master Catalogs...");
  const rxMedColl = rxConn.collection("medicines");
  const medRecMedColl = medConn.collection("medicines");

  await rxMedColl.deleteMany({});
  await medRecMedColl.deleteMany({});

  const medicineDocs = MEDICINES_DATA.map((m, idx) => ({
    _id: new mongoose.Types.ObjectId(),
    itemCode: `MED-${String(1001 + idx)}`,
    name: m.name,
    genericName: m.genericName,
    category: m.category,
    dosageForm: m.form,
    strength: m.strength,
    unitPrice: m.price,
    stockQuantity: m.stock,
    reorderLevel: 50,
    manufacturer: ["Sun Pharma", "Cipla Ltd", "Dr. Reddy's", "Lupin", "Torrent Pharma", "Zydus Healthcare", "Mankind"][idx % 7],
    status: "ACTIVE",
    requiresPrescription: !m.category.includes("Antacid") && !m.category.includes("Supplement"),
    createdAt: new Date(),
    updatedAt: new Date()
  }));

  await rxMedColl.insertMany(medicineDocs);
  await medRecMedColl.insertMany(medicineDocs);
  console.log(`   ✓ Successfully seeded ${medicineDocs.length} medicines in prescription-db & medical-record-db.`);

  // ---------------------------------------------------------------------------
  // 2. SEED 15 SPECIALIST DOCTORS
  // ---------------------------------------------------------------------------
  console.log("\n🩺 [2/6] Seeding 15 New Specialist Doctors...");
  const authColl = authConn.collection("users");
  const docColl = docConn.collection("doctors");

  const seededDoctors = [];
  for (let i = 0; i < NEW_DOCTORS_SPECS.length; i++) {
    const spec = NEW_DOCTORS_SPECS[i];
    const firstName = DOCTOR_FIRST_NAMES[i];
    const lastName = DOCTOR_LAST_NAMES[i];
    const email = `dr.${firstName.toLowerCase()}.${lastName.toLowerCase()}${101 + i}@hms.local`;
    const licenseNumber = `LIC-SPEC-${2000 + i}`;

    let user = await authColl.findOne({ email });
    if (!user) {
      const res = await authColl.insertOne({
        firstName,
        lastName,
        email,
        phone: `+91-98765${String(10000 + i).slice(1)}`,
        password: hashedPassword,
        passwordHistory: [hashedPassword],
        role: "DOCTOR",
        isVerified: true,
        isActive: true,
        failedLoginAttempts: 0,
        lockUntil: null,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      user = { _id: res.insertedId, firstName, lastName, email };
    }

    let doctor = await docColl.findOne({ licenseNumber });
    if (!doctor) {
      const docRes = await docColl.insertOne({
        userId: user._id,
        firstName,
        lastName,
        specialization: spec.spec,
        qualification: spec.qual,
        licenseNumber,
        phone: `+91-98765${String(10000 + i).slice(1)}`,
        email,
        experience: spec.exp,
        department: spec.dept,
        available: i % 5 !== 0, // 80% available
        address: {
          line1: `Suite ${300 + i}, Specialty Care Block`,
          line2: "Main Hospital Campus",
          city: "New Delhi",
          state: "Delhi",
          postalCode: "110001",
          country: "India"
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });
      doctor = { _id: docRes.insertedId, userId: user._id, firstName, lastName, department: spec.dept, specialization: spec.spec };
    }
    seededDoctors.push(doctor);
  }
  console.log(`   ✓ Seeded ${seededDoctors.length} new specialist doctors across 15 hospital departments.`);

  // ---------------------------------------------------------------------------
  // 3. SEED 50 HOSPITAL NURSES
  // ---------------------------------------------------------------------------
  console.log("\n👩‍⚕️ [3/6] Seeding 50 Hospital Nurses (Auth & Ward Staff Directory)...");
  const nurseColl = docConn.collection("nurses");
  const seededNurses = [];

  for (let i = 0; i < 50; i++) {
    const firstName = NURSE_FIRST_NAMES[i % NURSE_FIRST_NAMES.length];
    const lastName = NURSE_LAST_NAMES[i % NURSE_LAST_NAMES.length];
    const email = `nurse.${firstName.toLowerCase()}.${lastName.toLowerCase()}${100 + i}@hms.local`;
    const licenseNumber = `LIC-NUR-${5000 + i}`;
    const department = NURSE_DEPTS[i % NURSE_DEPTS.length];
    const shift = NURSE_SHIFTS[i % NURSE_SHIFTS.length];
    const experience = 2 + (i % 20);

    let user = await authColl.findOne({ email });
    if (!user) {
      const res = await authColl.insertOne({
        firstName,
        lastName,
        email,
        phone: `+91-97110${String(10000 + i).slice(1)}`,
        password: hashedPassword,
        passwordHistory: [hashedPassword],
        role: "NURSE",
        isVerified: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      user = { _id: res.insertedId, firstName, lastName, email };
    }

    let nurse = await nurseColl.findOne({ licenseNumber });
    if (!nurse) {
      const nurseRes = await nurseColl.insertOne({
        userId: user._id,
        firstName,
        lastName,
        email,
        phone: `+91-97110${String(10000 + i).slice(1)}`,
        licenseNumber,
        department,
        shift,
        experience,
        qualification: i % 3 === 0 ? "B.Sc Nursing, Critical Care Certified" : i % 3 === 1 ? "GNM (General Nursing & Midwifery)" : "M.Sc Nursing (Medical-Surgical)",
        onDuty: i % 4 !== 0,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      nurse = { _id: nurseRes.insertedId, name: `${firstName} ${lastName}`, department, shift };
    }
    seededNurses.push(nurse);
  }
  console.log(`   ✓ Seeded ${seededNurses.length} registered nurses across ICU, ER, Wards & OT.`);

  // ---------------------------------------------------------------------------
  // 4. SEED 100 NEW PATIENTS
  // ---------------------------------------------------------------------------
  console.log("\n🧑‍🤝‍🧑 [4/6] Seeding 100 Additional Patients with Medical Profiles...");
  const patColl = patConn.collection("patients");
  const seededPatients = [];

  for (let i = 0; i < 100; i++) {
    const fn = PAT_FIRST_NAMES[i % PAT_FIRST_NAMES.length];
    const ln = PAT_LAST_NAMES[i % PAT_LAST_NAMES.length];
    const email = `patient.${fn.toLowerCase()}.${ln.toLowerCase()}${200 + i}@hms.local`;
    const phone = `+91-98100${String(10000 + i).slice(1)}`;
    const age = 18 + (i * 3) % 65;
    const dob = new Date(Date.now() - age * 365.25 * 86400000);
    const gender = GENDERS[i % GENDERS.length];
    const bloodGroup = BLOOD_GROUPS[i % BLOOD_GROUPS.length];

    let user = await authColl.findOne({ email });
    if (!user) {
      const uRes = await authColl.insertOne({
        firstName: fn,
        lastName: ln,
        email,
        phone,
        password: hashedPassword,
        passwordHistory: [hashedPassword],
        role: "PATIENT",
        isVerified: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      user = { _id: uRes.insertedId, firstName: fn, lastName: ln, email };
    }

    let patient = await patColl.findOne({ userId: user._id });
    if (!patient) {
      const pRes = await patColl.insertOne({
        userId: user._id,
        firstName: fn,
        lastName: ln,
        dateOfBirth: dob,
        gender,
        bloodGroup,
        phone,
        address: {
          line1: `Flat ${101 + i}, Shanti Vihar Apartments`,
          line2: "Sector 14",
          city: "New Delhi",
          state: "Delhi",
          postalCode: "110075",
          country: "India"
        },
        emergencyContact: {
          name: `${fn} Kin`,
          relationship: i % 2 === 0 ? "Spouse" : "Parent",
          phone: `+91-98100${String(20000 + i).slice(1)}`
        },
        medicalHistory: [
          {
            condition: DIAGNOSES_POOL[i % DIAGNOSES_POOL.length].diagnosis,
            diagnosisDate: new Date(Date.now() - (60 + (i % 300)) * 86400000),
            notes: "Documented in clinic visit."
          }
        ],
        allergies: i % 4 === 0 ? [{ substance: "Penicillin", reaction: "Skin urticaria and mild swelling", severity: "MODERATE" }] : [],
        currentMedications: [
          {
            medicationName: MEDICINES_DATA[i % MEDICINES_DATA.length].name,
            dosage: MEDICINES_DATA[i % MEDICINES_DATA.length].strength,
            frequency: "Once daily after breakfast",
            prescribedBy: `Dr. ${DOCTOR_FIRST_NAMES[i % DOCTOR_FIRST_NAMES.length]} ${DOCTOR_LAST_NAMES[i % DOCTOR_LAST_NAMES.length]}`,
            startDate: new Date(Date.now() - 30 * 86400000)
          }
        ],
        insurance: {
          providerName: ["Star Health Insurance", "HDFC ERGO Health", "Care Health Insurance", "Max Bupa / Niva Bupa"][i % 4],
          policyNumber: `POL-HLTH-${30000 + i}`,
          memberId: `MEM-${40000 + i}`,
          planType: "Comprehensive Family Floater",
          coverageStartDate: new Date("2025-01-01"),
          coverageEndDate: new Date("2026-12-31"),
          status: "ACTIVE"
        },
        profileStatus: "ACTIVE",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      patient = { _id: pRes.insertedId, userId: user._id, firstName: fn, lastName: ln };
    }
    seededPatients.push(patient);
  }
  console.log(`   ✓ Seeded ${seededPatients.length} new patients with clinical profiles & insurance.`);

  // ---------------------------------------------------------------------------
  // 5. SEED 100 PREVIOUS CLINICAL MEDICAL RECORDS
  // ---------------------------------------------------------------------------
  console.log("\n📋 [5/6] Seeding 100 Previous Clinical Medical Records...");
  const medRecColl = medConn.collection("medicalrecords");
  const allDoctors = await docColl.find({}).toArray();
  const allPatients = await patColl.find({}).toArray();
  const apptColl = apptConn.collection("appointments");

  const medicalRecordDocs = [];
  const generatedAppts = [];

  for (let i = 0; i < 100; i++) {
    const patient = allPatients[i % allPatients.length];
    const doctor = allDoctors[i % allDoctors.length];
    const clinicalCase = DIAGNOSES_POOL[i % DIAGNOSES_POOL.length];
    const med1 = MEDICINES_DATA[i % MEDICINES_DATA.length];
    const med2 = MEDICINES_DATA[(i + 15) % MEDICINES_DATA.length];
    const recordDate = new Date(Date.now() - (10 + (i * 3.2)) * 86400000);

    const apptId = new mongoose.Types.ObjectId();
    generatedAppts.push({
      _id: apptId,
      patientId: patient._id,
      doctorId: doctor._id,
      scheduledAt: recordDate,
      status: "COMPLETED",
      reason: `Consultation for ${clinicalCase.diagnosis}`,
      notes: "Follow-up consultation successfully completed.",
      createdBy: doctor.userId || doctor._id,
      createdAt: recordDate,
      updatedAt: recordDate
    });

    medicalRecordDocs.push({
      _id: new mongoose.Types.ObjectId(),
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentId: apptId,
      diagnosis: clinicalCase.diagnosis,
      symptoms: clinicalCase.symptoms,
      treatment: clinicalCase.treatment,
      medications: [
        { name: med1.name, dosage: med1.strength, frequency: "Twice daily with meals" },
        { name: med2.name, dosage: med2.strength, frequency: "Once daily before sleep" }
      ],
      notes: `Patient showed good clinical compliance. Vitals stable. Follow-up advised after 3 weeks or SOS.`,
      status: i % 3 === 0 ? "RESOLVED" : "ACTIVE",
      createdBy: `Dr. ${doctor.firstName} ${doctor.lastName}`,
      createdAt: recordDate,
      updatedAt: recordDate
    });
  }

  await apptColl.insertMany(generatedAppts);
  await medRecColl.insertMany(medicalRecordDocs);
  console.log(`   ✓ Seeded ${medicalRecordDocs.length} clinical medical records spanning past 12 months.`);

  // ---------------------------------------------------------------------------
  // 6. SEED 200 DETAILED PRESCRIPTIONS
  // ---------------------------------------------------------------------------
  console.log("\n💊 [6/6] Seeding 200 Comprehensive Prescriptions...");
  const rxColl = rxConn.collection("prescriptions");
  const prescriptionDocs = [];

  for (let i = 0; i < 200; i++) {
    const patient = allPatients[i % allPatients.length];
    const doctor = allDoctors[i % allDoctors.length];
    const medA = MEDICINES_DATA[i % MEDICINES_DATA.length];
    const medB = MEDICINES_DATA[(i + 22) % MEDICINES_DATA.length];
    const medC = MEDICINES_DATA[(i + 47) % MEDICINES_DATA.length];
    const rxDate = new Date(Date.now() - (2 + (i * 1.5)) * 86400000);

    const apptId = generatedAppts[i % generatedAppts.length]._id;

    prescriptionDocs.push({
      _id: new mongoose.Types.ObjectId(),
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentId: apptId,
      medicines: [
        {
          name: medA.name,
          dosage: medA.strength,
          frequency: i % 2 === 0 ? "1-0-1 (After Meals)" : "1-0-0 (Morning)",
          duration: "7 days"
        },
        {
          name: medB.name,
          dosage: medB.strength,
          frequency: "0-0-1 (Night at bedtime)",
          duration: "14 days"
        },
        ...(i % 3 === 0
          ? [
              {
                name: medC.name,
                dosage: medC.strength,
                frequency: "1-1-1 (PRN for symptoms)",
                duration: "5 days"
              }
            ]
          : [])
      ],
      instructions: "Take oral medications with a full glass of water. Report any allergic symptoms or gastrointestinal distress immediately.",
      status: i % 4 === 0 ? "COMPLETED" : i % 15 === 0 ? "CANCELLED" : "PRESCRIBED",
      prescribedAt: rxDate,
      createdBy: doctor.userId || doctor._id,
      createdAt: rxDate,
      updatedAt: rxDate
    });
  }

  await rxColl.insertMany(prescriptionDocs);
  console.log(`   ✓ Seeded ${prescriptionDocs.length} prescription documents into prescription-db.`);

  // ---------------------------------------------------------------------------
  // SUMMARY REPORT
  // ---------------------------------------------------------------------------
  console.log("\n==================================================================");
  console.log("       DATA GENERATION AND CLUSTER SYNC COMPLETED!                ");
  console.log("==================================================================");
  console.log(`• Medicines in Master Catalog:  ${await rxMedColl.countDocuments()}`);
  console.log(`• Total Patients in System:     ${await patColl.countDocuments()}`);
  console.log(`• Total Doctors in Directory:   ${await docColl.countDocuments()}`);
  console.log(`• Hospital Nurses on Duty:      ${await nurseColl.countDocuments()}`);
  console.log(`• Total Appointments in System: ${await apptColl.countDocuments()}`);
  console.log(`• Medical Consult Records:      ${await medRecColl.countDocuments()}`);
  console.log(`• Total Prescriptions:          ${await rxColl.countDocuments()}`);
  console.log(`• Total Authenticated Users:    ${await authColl.countDocuments()}`);
  console.log("==================================================================\n");

  await Promise.all([
    authConn.close(),
    docConn.close(),
    patConn.close(),
    apptConn.close(),
    rxConn.close(),
    medConn.close()
  ]);
}

generateHospitalDataset().catch((err) => {
  console.error("FATAL ERROR IN DATA GENERATION:", err);
  process.exit(1);
});

