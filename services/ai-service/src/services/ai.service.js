import { GoogleGenAI } from "@google/genai";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const askAi = async (prompt) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
    });

    return response.text?.trim() || "No response was generated.";
  } catch (err) {
    console.warn("[AI Service] Gemini generateContent failed:", err.message);
    throw err;
  }
};

export const summarizeRecord = (record) =>
  askAi(
    `Summarize this medical record for a healthcare professional in a few concise sentences. Do not add facts.

Diagnosis: ${record.diagnosis}
Symptoms: ${record.symptoms}
Treatment: ${record.treatment || "Not provided"}
Notes: ${record.notes || "Not provided"}`
  );

export const analyzeSymptoms = (input) =>
  askAi(
    `Review these symptoms as general health information only.
List possible causes (not a diagnosis), warning signs that need urgent medical attention, and general recommendations.
Encourage evaluation by a qualified doctor.

Symptoms: ${input.symptoms}
Age: ${input.age || 30}
Gender: ${input.gender || "General"}`
  );

export const summarizePrescription = (input) =>
  askAi(
    `Explain this prescription in simple, patient-friendly language.
Repeat the dose and frequency exactly.
Do not change the prescription or give new treatment advice.

Medicines: ${JSON.stringify(input.medicines)}`
  );

// Fetch doctors from Doctor Service API
const fetchDoctorsFromService = async (token) => {
  try {
    const authHeader = token
      ? token.startsWith("Bearer ")
        ? token
        : `Bearer ${token}`
      : `Bearer ${jwt.sign({ id: "system-ai-service", role: "ADMIN" }, env.ACCESS_TOKEN_SECRET, { expiresIn: "10m" })}`;

    const response = await fetch(`${env.DOCTOR_SERVICE_URL}/api/doctors?limit=200`, {
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      console.warn(`[AI Service] Doctor service responded with ${response.status}`);
      return [];
    }

    const json = await response.json();
    if (Array.isArray(json.data)) {
      return json.data;
    }
    return json.data?.doctors || json.doctors || [];
  } catch (err) {
    console.error("[AI Service] Error fetching doctors from doctor-service:", err.message);
    return [];
  }
};

const cleanJsonText = (text) => {
  if (!text) return "";
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }
  return cleaned.trim();
};

// Specialty Guidance Profiles with Clinical Rationale, Meanwhile Measures, and Medication Safety Rules
const SPECIALTY_PROFILES = {
  Cardiology: {
    specialty: "Cardiology",
    department: "Cardiology",
    docKeywords: ["Cardiology", "Cardiologist", "Heart", "Cardiac"],
    rationale: "Cardiovascular symptoms such as chest discomfort, palpitations, or shortness of breath can have several causes and may warrant clinical evaluation by a Cardiology specialist.",
    meanwhile: [
      "Rest in a comfortable, seated or semi-reclined position",
      "Avoid strenuous physical exertion or lifting",
      "Avoid caffeine, tobacco, or stimulant intake",
      "Monitor your pulse and breathing rate"
    ],
    medication: "No prescription heart or blood pressure medication should be started or modified based on this chat. A physician or pharmacist must review all cardiac medications.",
    safety: "Seek urgent emergency medical attention immediately if you experience crushing or radiating chest pain, severe shortness of breath, fainting, or sudden cold sweats."
  },
  Orthopedics: {
    specialty: "Orthopedics",
    department: "Orthopedics",
    docKeywords: ["Orthopedics", "Orthopedic", "Joint", "Spine", "Sports"],
    rationale: "Musculoskeletal symptoms such as joint pain, stiffness, or back discomfort can have several causes. An orthopedic evaluation may be appropriate.",
    meanwhile: [
      "Avoid activities or heavy lifting that significantly increase the pain",
      "Rest the affected area and elevate if swollen",
      "Use gentle movement within a pain-free range if comfortable",
      "Apply a cold pack wrapped in a towel for 15 minutes at a time if acutely inflamed"
    ],
    medication: "No prescription painkillers, steroids, or muscle relaxants should be taken without a doctor's prescription. For mild discomfort, follow package directions for safe OTC pain relievers you know are suitable for your health profile.",
    safety: "Seek prompt medical care if unable to bear weight, if the joint appears visibly deformed, or if pain is accompanied by fever, severe numbness, or loss of sensation."
  },
  Dermatology: {
    specialty: "Dermatology",
    department: "Dermatology",
    docKeywords: ["Dermatology", "Dermatologist", "Skin"],
    rationale: "Cutaneous symptoms such as skin rashes, itching, or localized irritation can stem from various causes. A dermatologist consultation may be suitable.",
    meanwhile: [
      "Avoid scratching or rubbing the affected skin to prevent secondary irritation or infection",
      "Wash with lukewarm water and a gentle, fragrance-free cleanser",
      "Apply a plain, fragrance-free moisturizer or barrier cream",
      "Avoid harsh soaps, detergents, or unverified home remedies"
    ],
    medication: "Do not apply prescription steroid creams, topical antibiotics, or oral medications without a physician's evaluation.",
    safety: "Seek immediate medical attention if the rash spreads rapidly, forms severe blisters, or is accompanied by difficulty breathing, facial swelling, or high fever."
  },
  Pediatrics: {
    specialty: "Pediatrics",
    department: "Pediatrics",
    docKeywords: ["Pediatrics", "Pediatrician", "Neonatal"],
    rationale: "Symptoms in infants, children, or adolescents are best evaluated by a pediatrician to ensure age-appropriate clinical assessment.",
    meanwhile: [
      "Encourage regular sips of fluids (water, oral rehydration solution, or breastmilk/formula)",
      "Ensure the child gets plenty of restful sleep in a comfortable room",
      "Dress the child in lightweight clothing and avoid heavy bundling",
      "Monitor body temperature and activity level regularly"
    ],
    medication: "Never give aspirin to children or teenagers. Follow package instructions strictly for pediatric OTC fever relievers appropriate for the child's weight and age, or consult a pharmacist.",
    safety: "Seek emergency pediatric evaluation immediately if the child has difficulty breathing, is unusually lethargic or difficult to wake, develops a stiff neck, or shows a non-blanching rash."
  },
  Gastroenterology: {
    specialty: "Gastroenterology",
    department: "Gastroenterology",
    docKeywords: ["Gastroenterology", "Gastroenterologist", "Hepatologist", "Digestive"],
    rationale: "Digestive complaints such as persistent stomach discomfort, acid reflux, or bowel irregularity can have multiple causes. A gastroenterology evaluation may be appropriate.",
    meanwhile: [
      "Stay hydrated with small, frequent sips of water or clear electrolyte broths",
      "Consume bland, low-fat foods (e.g. rice, bananas, toast, oatmeal)",
      "Avoid spicy, greasy, acidic foods, caffeine, and alcohol",
      "Avoid lying down immediately after meals"
    ],
    medication: "Do not start prescription stomach or bowel medications without medical evaluation. Consult a pharmacist regarding basic OTC antacids if suitable for you.",
    safety: "Seek emergency medical care if you experience severe abdominal pain, persistent vomiting, black or bloody stools, or signs of dehydration."
  },
  Pulmonology: {
    specialty: "Pulmonology",
    department: "Pulmonology",
    docKeywords: ["Pulmonology", "Pulmonologist", "Respiratory"],
    rationale: "Respiratory symptoms such as persistent cough, wheezing, or chest congestion can have various causes and may warrant evaluation by a pulmonologist.",
    meanwhile: [
      "Stay well hydrated with warm fluids to help soothe the airways",
      "Get plenty of rest and avoid physical overexertion",
      "Avoid smoke, dust, strong fumes, and other respiratory irritants",
      "Use a cool-mist humidifier or warm steam if comfortable"
    ],
    medication: "Do not use prescription inhalers, steroids, or antibiotics without a physician's prescription. A doctor or pharmacist can advise on appropriate supportive options.",
    safety: "Seek urgent emergency care if you develop severe difficulty breathing, persistent shortness of breath at rest, chest tightness, or bluish lips/fingertips."
  },
  Neurology: {
    specialty: "Neurology",
    department: "Neurology",
    docKeywords: ["Neurology", "Neurologist", "Neuro"],
    rationale: "Neurological symptoms such as recurrent headaches, nerve tingling, or dizziness can have several causes. A neurology consultation may be appropriate.",
    meanwhile: [
      "Rest in a quiet, dark, and calm environment",
      "Stay adequately hydrated and avoid skipping meals",
      "Avoid bright screens, loud noises, and known migraine triggers",
      "Keep a log of symptoms, duration, and potential triggers"
    ],
    medication: "No prescription neurological drugs, sedatives, or migraine-specific medications should be taken without a physician's prescription.",
    safety: "Seek immediate emergency attention if experiencing sudden severe 'thunderclap' headache, facial weakness, arm numbness, slurred speech, confusion, or sudden vision loss."
  },
  ENT: {
    specialty: "ENT",
    department: "ENT",
    docKeywords: ["ENT", "Otolaryngologist", "Head and Neck"],
    rationale: "Ear, nose, throat, or sinus symptoms can have several causes. An evaluation by an ENT specialist (Otolaryngologist) may be appropriate.",
    meanwhile: [
      "Stay hydrated with warm water or herbal teas",
      "Use gentle saline nasal sprays or warm saline gargles",
      "Avoid loud noises if ear pain is present",
      "Rest your voice if throat discomfort is present"
    ],
    medication: "No prescription antibiotic drops or oral antibiotics should be used without a physician examining the ear canal or throat.",
    safety: "Seek urgent care if experiencing difficulty swallowing or breathing, severe ear swelling, high fever with stiff neck, or sudden hearing loss."
  },
  Ophthalmology: {
    specialty: "Ophthalmology",
    department: "Ophthalmology",
    docKeywords: ["Ophthalmology", "Ophthalmologist", "Eye"],
    rationale: "Visual symptoms and eye discomfort can have various causes. An evaluation by an Ophthalmologist or eye surgeon is recommended.",
    meanwhile: [
      "Avoid rubbing or pressing on the eyes",
      "Remove contact lenses immediately if irritation occurs",
      "Wear sunglasses to reduce light sensitivity if needed",
      "Use preservative-free artificial tear drops if eyes feel dry"
    ],
    medication: "Do not use prescription steroid or antibiotic eye drops without a doctor's examination.",
    safety: "Seek emergency ophthalmologic evaluation immediately if experiencing sudden vision loss, flashes of light, severe eye pain, or chemical eye exposure."
  },
  GeneralMedicine: {
    specialty: "General Medicine",
    department: "General Medicine",
    docKeywords: ["General Medicine", "General Physician", "Internal Medicine", "Family"],
    rationale: "General systemic symptoms such as fatigue, mild fever, or body aches can have several causes. An initial consultation with a General Physician is recommended for comprehensive assessment.",
    meanwhile: [
      "Get adequate restorative rest and sleep",
      "Maintain hydration with water, broths, and clear fluids",
      "Monitor body temperature and symptom progression",
      "Avoid strenuous physical activities until evaluated"
    ],
    medication: "No prescription antibiotics, antivirals, or controlled medicines should be started without a physician's examination. Follow package instructions for any safe OTC medicines.",
    safety: "Seek medical evaluation if symptoms worsen, persist for more than a few days, or if high fever, severe weakness, or shortness of breath develop."
  }
};

// Deterministic Clinical Triage Fallback
const deterministicTriage = (userText, conversation = []) => {
  const currentText = (userText || "").toLowerCase();

  // Extract prior user context to maintain continuity across multi-turn chat
  let combinedContext = currentText;
  if (Array.isArray(conversation) && conversation.length > 0) {
    const priorUserTexts = conversation
      .filter((c) => c && (c.sender === "user" || !c.sender))
      .map((c) => (c.text || c.message || "").toLowerCase())
      .join(" ");
    combinedContext = `${priorUserTexts} ${currentText}`;
  }

  // 1. Red-Flag Emergencies
  const emergencyKeywords = [
    "severe chest pain", "difficulty breathing", "chest pain and difficulty breathing",
    "cannot breathe", "can't breathe", "gasping for air", "trouble breathing",
    "crushing chest pain", "radiating to left arm", "radiating to arm", "radiating to jaw",
    "sudden weakness", "weakness on one side", "difficulty speaking", "sudden difficulty speaking",
    "slurred speech", "facial droop", "loss of consciousness", "unconscious",
    "severe bleeding", "uncontrolled bleeding", "heavy bleeding", "severe allergic",
    "allergic reaction", "anaphylaxis", "major trauma", "severe trauma",
    "seizure", "convulsion", "suicide", "suicidal", "coughing blood"
  ];
  if (emergencyKeywords.some((k) => currentText.includes(k) || combinedContext.includes(k))) {
    return {
      isMedicalInquiry: true,
      isEmergency: true,
      emergencyMessage: "These symptoms could require urgent medical attention.",
      specialty: "Emergency Medicine",
      department: "Emergency Medicine",
      keywords: ["Emergency", "Trauma", "Critical"],
      clinicalRationale: "Acute red-flag symptoms require immediate emergency evaluation.",
    };
  }

  // Check if asking about available doctors or specialists
  const availabilityQueries = [
    "which doctor", "available doctor", "doctors available", "who is available",
    "show doctors", "list doctors", "find a doctor", "doctor list", "see a doctor",
    "which specialist", "what doctor", "who can i see"
  ];
  const isDoctorInquiry = availabilityQueries.some((q) => currentText.includes(q));

  // 3. Specialty Keyword Mapping (check current message first, then combined conversation context)
  const checkSpecialty = (text) => {
    if (text.includes("knee") || text.includes("back pain") || text.includes("joint") || text.includes("bone") || text.includes("fracture") || text.includes("ortho") || text.includes("spine") || text.includes("shoulder") || text.includes("arthritis") || text.includes("sprain")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Orthopedics };
    }
    if (text.includes("rash") || text.includes("skin") || text.includes("itch") || text.includes("eczema") || text.includes("psoriasis") || text.includes("acne") || text.includes("mole") || text.includes("dermatitis") || text.includes("hives")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Dermatology };
    }
    if (text.includes("child") || text.includes("baby") || text.includes("infant") || text.includes("toddler") || text.includes("kid") || text.includes("pediatric") || text.includes("son") || text.includes("daughter")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Pediatrics };
    }
    if (text.includes("heart") || text.includes("chest") || text.includes("cardio") || text.includes("palpitation") || text.includes("angina") || text.includes("blood pressure") || text.includes("bp")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Cardiology };
    }
    if (text.includes("stomach") || text.includes("gastric") || text.includes("abdominal") || text.includes("acid") || text.includes("reflux") || text.includes("diarrhea") || text.includes("constipation") || text.includes("nausea") || text.includes("gerd")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Gastroenterology };
    }
    if (text.includes("lung") || text.includes("cough") || text.includes("breath") || text.includes("wheez") || text.includes("asthma") || text.includes("pulmonary") || text.includes("bronch")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Pulmonology };
    }
    if (text.includes("headache") || text.includes("migraine") || text.includes("seizure") || text.includes("numbness") || text.includes("tingling") || text.includes("nerve") || text.includes("dizzy") || text.includes("vertigo") || text.includes("neurolog")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Neurology };
    }
    if (text.includes("ear") || text.includes("nose") || text.includes("throat") || text.includes("sinus") || text.includes("hearing") || text.includes("tonsil") || text.includes("tinnitus")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.ENT };
    }
    if (text.includes("eye") || text.includes("vision") || text.includes("blur") || text.includes("glaucoma") || text.includes("cataract") || text.includes("sight")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.Ophthalmology };
    }
    if (text.includes("fever") || text.includes("weakness") || text.includes("fatigue") || text.includes("flu") || text.includes("cold") || text.includes("sick") || text.includes("unwell") || text.includes("checkup")) {
      return { isMedicalInquiry: true, isEmergency: false, ...SPECIALTY_PROFILES.GeneralMedicine };
    }
    return null;
  };

  const directMatch = checkSpecialty(currentText);
  if (directMatch) return directMatch;

  const contextMatch = checkSpecialty(combinedContext);
  if (contextMatch) return contextMatch;

  if (isDoctorInquiry) {
    return {
      isMedicalInquiry: true,
      isEmergency: false,
      isGeneralDoctorList: true,
      specialty: "General Medicine",
      department: "General Medicine",
      keywords: ["General Medicine", "Cardiology", "Orthopedics", "Pediatrics"],
      clinicalRationale: "Here are currently available doctors in the hospital directory ready for consultations.",
    };
  }

  // Non-medical inquiry
  return { isMedicalInquiry: false, isEmergency: false };
};

export const chatWithAi = async (input, userToken) => {
  const userText = input.message || input.prompt || input.symptoms || "";
  const conversationContext =
    input.conversation && Array.isArray(input.conversation) && input.conversation.length > 0
      ? `\nPrior context:\n${input.conversation.slice(-4).map((c) => `${c.sender}: ${c.text || c.message}`).join("\n")}\n`
      : "";

  // Step 1: Medical Triage Analysis
  let triage = deterministicTriage(userText, input.conversation);

  try {
    const triagePrompt = `You are a clinical triage analyzer for a hospital management system.
Analyze the user's message to classify their inquiry and determine safety triage.

Respond ONLY with a JSON object strictly matching this format (no markdown formatting, no code fences):
{
  "isMedicalInquiry": true,
  "isEmergency": false,
  "emergencyMessage": "",
  "specialty": "Cardiology",
  "department": "Cardiology",
  "keywords": ["Cardiologist", "Cardiology", "Heart", "Chest"],
  "clinicalRationale": "Cardiovascular symptoms can have several causes. An evaluation by a Cardiology specialist may be appropriate."
}

Rules:
1. isEmergency must be true ONLY if user describes acute red flags: severe crushing chest pain, acute severe shortness of breath, sudden one-sided weakness, sudden difficulty speaking, loss of consciousness, severe uncontrolled bleeding, anaphylaxis, acute major trauma, or suicidal emergency.
2. Never claim to diagnose a confirmed disease (use cautious phrasing like "These symptoms can have several causes", "A medical evaluation may be appropriate", "An orthopedic specialist may be suitable").
3. Do not prescribe prescription medicines.
4. If not a medical/symptom/doctor inquiry (e.g. general greeting like "Hello", "How are you"), set isMedicalInquiry to false.

${conversationContext}
User Query: "${userText}"`;

    const rawTriageResponse = await askAi(triagePrompt);
    const parsed = JSON.parse(cleanJsonText(rawTriageResponse));
    if (parsed && typeof parsed === "object" && parsed.specialty) {
      triage = { ...triage, ...parsed };
    }
  } catch (err) {
    console.warn("[AI Service] Using clinical triage profile fallback:", err.message);
  }

  // Emergency Red-Flag Response
  if (triage.isEmergency) {
    const emergencyText = `🚨 **EMERGENCY MEDICAL WARNING**

${triage.emergencyMessage || "These symptoms could require urgent medical attention."}

**Please take immediate action:**
• **Contact your local emergency service (e.g. 911 / 112 / emergency hotline)** or go to the nearest emergency department immediately.
• **Do not wait for an online response or a routine appointment.**
• Do not attempt to drive yourself if experiencing severe chest pain, shortness of breath, dizziness, or loss of consciousness.

Our Hospital Emergency Medicine Department is open 24/7 for acute critical care.

---
*Disclaimer: This AI Assistant provides informational guidance only and does not replace emergency medical triage or diagnosis.*`;

    return {
      text: emergencyText,
      specialty: "Emergency Medicine",
      isEmergency: true,
      recommendations: [],
      meanwhileGuidance: ["Seek emergency medical attention immediately", "Do not drive yourself", "Remain in a safe, resting position"],
      medicationNotice: "No medications should be initiated without immediate emergency medical supervision.",
      safetyWarning: "Immediate emergency department evaluation required.",
      disclaimer: "Informational only • Seek emergency care immediately for acute symptoms.",
    };
  }

  // Non-medical / General Greeting Response
  if (!triage.isMedicalInquiry) {
    let generalReply = "Hello! I am your HMS Assistant. You can describe any symptoms you are experiencing, ask which doctor to consult, or inquire about available doctors in our hospital.";
    try {
      generalReply = await askAi(
        `You are an intelligent clinical and administrative AI assistant built into the Hospital Management System (HMS).
You help hospital staff and patients with general health guidance, doctor recommendations, and appointment workflows.
Always maintain a professional, empathetic, and helpful tone.
Keep responses clear and concise.
Never prescribe prescription medicines or diagnose diseases.
${conversationContext}
User query: ${userText}`
      );
    } catch (err) {
      generalReply = `Hello! I am your HMS Clinical & Administrative Assistant. How can I help you today? You can describe your symptoms, ask which doctor to consult, or inquire about hospital services.`;
    }

    return {
      text: generalReply,
      specialty: null,
      isEmergency: false,
      recommendations: [],
      meanwhileGuidance: [],
      medicationNotice: null,
      safetyWarning: null,
      disclaimer: "Informational only • Does not replace clinical diagnosis.",
    };
  }

  // Step 2: Fetch actual doctors from Doctor Service Database
  const allDoctors = await fetchDoctorsFromService(userToken);

  // Filter matching doctors
  let matchedDoctors = [];
  const targetSpecialty = (triage.specialty || "").toLowerCase();
  const targetDept = (triage.department || "").toLowerCase();
  const keywords = Array.isArray(triage.keywords) ? triage.keywords.map((k) => String(k).toLowerCase()) : [];

  if (triage.isGeneralDoctorList) {
    // If asking generally for available doctors, show top available across key specialties
    matchedDoctors = allDoctors.filter((doc) => doc.available !== false);
  } else {
    matchedDoctors = allDoctors.filter((doc) => {
      const docSpec = (doc.specialization || "").toLowerCase();
      const docDept = (doc.department || "").toLowerCase();
      const docName = `${doc.firstName || ""} ${doc.lastName || ""}`.toLowerCase();

      const matchesSpecialty =
        targetSpecialty && (docSpec.includes(targetSpecialty) || targetSpecialty.includes(docSpec));
      const matchesDept =
        targetDept && (docDept.includes(targetDept) || targetDept.includes(docDept));
      const matchesKeyword = keywords.some(
        (kw) => kw && (docSpec.includes(kw) || docDept.includes(kw) || docName.includes(kw))
      );

      return matchesSpecialty || matchesDept || matchesKeyword;
    });
  }

  // Rank: Available doctors first, sorted by experience descending
  const sortedDoctors = matchedDoctors.sort((a, b) => {
    if (a.available === b.available) {
      return (b.experience || 0) - (a.experience || 0);
    }
    return a.available ? -1 : 1;
  });

  const topDoctors = sortedDoctors.slice(0, 4);

  // Structured recommendations for UI cards
  const structuredRecommendations = topDoctors.map((doc, idx) => ({
    doctorId: doc._id || doc.id,
    name: `Dr. ${doc.firstName} ${doc.lastName}`,
    specialization: doc.specialization,
    department: doc.department,
    qualification: doc.qualification,
    experience: doc.experience,
    available: doc.available !== false,
    phone: doc.phone,
    email: doc.email,
    location: doc.address ? `${doc.address.city}, ${doc.address.state}` : "Main Hospital Campus",
    matchRank: idx === 0 ? "Best match" : idx === 1 ? "Good match" : "Alternative",
  }));

  // Step 3: Compose Structured Medical Guidance Response
  const specialtyTitle = triage.specialty || triage.department || "Specialist Care";
  const profile = SPECIALTY_PROFILES[triage.specialty] || SPECIALTY_PROFILES.GeneralMedicine;

  const rationale =
    triage.clinicalRationale ||
    `These symptoms can have several causes. A medical evaluation by a specialist in **${specialtyTitle}** may be appropriate.`;

  const meanwhilePoints = profile.meanwhile || [
    "Rest and avoid strenuous activities",
    "Stay adequately hydrated",
    "Monitor your symptoms closely"
  ];

  const medNotice =
    profile.medication ||
    "No prescription medication should be started based only on this chat. A doctor or pharmacist can advise you about appropriate medication.";

  const safetyNote =
    profile.safety ||
    "If symptoms become severe, persist, or you develop sudden acute complications, seek prompt medical care.";

  // Build clean, sectioned response text
  let formattedText = `### Possible Specialty\n**${specialtyTitle}**\n\n${rationale}\n\n`;

  if (topDoctors.length > 0) {
    const availableDocs = topDoctors.filter((d) => d.available !== false);
    const unavailableDocs = topDoctors.filter((d) => d.available === false);

    formattedText += `### Available Doctors (Hospital Directory)\n`;
    if (availableDocs.length > 0) {
      availableDocs.forEach((doc, i) => {
        formattedText += `${i + 1}. **Dr. ${doc.firstName} ${doc.lastName}** — *${doc.specialization}*\n`;
        formattedText += `   • **Experience:** ${doc.experience} years • ${doc.qualification}\n`;
        formattedText += `   • **Availability:** Currently Available\n`;
        formattedText += `   • **Department:** ${doc.department}\n\n`;
      });
    }

    if (unavailableDocs.length > 0) {
      formattedText += `*Alternative Specialists (Currently on Leave):*\n`;
      unavailableDocs.forEach((doc) => {
        formattedText += `• **Dr. ${doc.firstName} ${doc.lastName}** (${doc.specialization}) — On Leave\n`;
      });
      formattedText += `\n`;
    }
  } else {
    formattedText += `### Available Doctors\nThere are currently no active specialists in **${specialtyTitle}** with open slots in our database. Please contact hospital reception at **+1-555-0100** or consult a **General Physician**.\n\n`;
  }

  formattedText += `### What you can do meanwhile\n`;
  meanwhilePoints.forEach((pt) => {
    formattedText += `• ${pt}\n`;
  });
  formattedText += `\n`;

  formattedText += `### Medication Safety\n${medNotice}\n\n`;

  formattedText += `### Safety & When to Seek Urgent Care\n${safetyNote}\n\n`;

  formattedText += `---\n*Disclaimer: Doctor recommendations and health guidance are for informational purposes only and do not constitute a medical diagnosis. Please consult a licensed physician for professional medical evaluation.*`;

  return {
    text: formattedText,
    specialty: specialtyTitle,
    isEmergency: false,
    recommendations: structuredRecommendations,
    meanwhileGuidance: meanwhilePoints,
    medicationNotice: medNotice,
    safetyWarning: safetyNote,
    disclaimer: "Informational only • Does not replace in-person clinical diagnosis.",
  };
};