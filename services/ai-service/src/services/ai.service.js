import { GoogleGenAI } from "@google/genai";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const askAi = async (prompt, timeoutMs = 15000) => {
  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Gemini API call timed out")), timeoutMs)
    );
    const genPromise = ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
    });

    const response = await Promise.race([genPromise, timeoutPromise]);
    return response.text?.trim() || "";
  } catch (err) {
    console.warn("[AI Service] External Gemini API call bypassed or limited:", err.message);
    return null;
  }
};

export const summarizeRecord = async (record) => {
  const prompt = `Summarize this clinical medical record for healthcare professionals concisely. Do not add facts.
Diagnosis: ${record.diagnosis}
Symptoms: ${record.symptoms}
Treatment: ${record.treatment || "Not provided"}
Notes: ${record.notes || "Not provided"}`;

  const aiResult = await askAi(prompt);
  if (aiResult) return aiResult;

  return `Patient diagnosed with ${record.diagnosis}. Documented symptoms include ${record.symptoms || "standard clinical indicators"}. Treatment regimen: ${record.treatment || "Supportive clinical management"}. Notes: ${record.notes || "Routine follow-up advised."}`;
};

export const analyzeSymptoms = async (input) => {
  const prompt = `Review these symptoms as general health information only.
List possible causes (not a confirmed diagnosis), warning signs that need urgent medical attention, and recommendations.
Symptoms: ${input.symptoms}
Age: ${input.age || 30}
Gender: ${input.gender || "General"}`;

  const aiResult = await askAi(prompt);
  if (aiResult) return aiResult;

  return `Review of reported symptoms (${input.symptoms}):\n• Potential Causes: These symptoms may stem from several mild to moderate clinical factors.\n• Warning Signs: Seek immediate medical care if pain worsens acutely, or if high fever or loss of mobility occurs.\n• Recommendation: In-person clinical assessment by a licensed physician is strongly advised.`;
};

export const summarizePrescription = async (input) => {
  const prompt = `Explain this prescription in simple, patient-friendly language.
Repeat the dose and frequency exactly. Do not change prescription or give new treatment advice.
Medicines: ${JSON.stringify(input.medicines)}`;

  const aiResult = await askAi(prompt);
  if (aiResult) return aiResult;

  const medsList = Array.isArray(input.medicines)
    ? input.medicines.map((m) => `• ${m.name}: ${m.dose || "As directed"} (${m.frequency || "Follow physician instructions"})`).join("\n")
    : "Follow all prescribing doctor instructions carefully.";

  return `Prescription Instructions:\n${medsList}\n\nPlease take medications as prescribed with meals or water as directed. Consult your pharmacist or prescribing doctor if you experience adverse effects.`;
};

// Fetch actual doctors from Doctor Service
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
      console.warn(`[AI Service] Doctor service responded with status ${response.status}`);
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

// Comprehensive Medical Specialty Profiles & Clinical Guidance Engine
const SPECIALTY_PROFILES = {
  Orthopedics: {
    specialty: "Orthopedics",
    department: "Orthopedics",
    docKeywords: ["Orthopedics", "Orthopedic", "Joint", "Spine", "Sports", "Bone"],
    bodyParts: ["knee", "back", "joint", "shoulder", "hip", "ankle", "spine", "neck", "wrist", "elbow", "leg", "bone"],
    possibleCauses: [
      "Patellofemoral irritation or mechanical joint stress",
      "Localized joint inflammation, arthritis, or synovitis",
      "Ligament sprain, tendonitis, or meniscal irritation",
      "Muscular strain or overuse injury"
    ],
    rationale: "Musculoskeletal symptoms such as joint pain, swelling, and difficulty with weight-bearing activities (e.g. climbing stairs) can have several possible causes. An evaluation by an **Orthopedic specialist** is recommended for a precise diagnosis and tailored management plan.",
    meanwhile: [
      "Avoid high-impact activities or heavy stair climbing that significantly aggravate the pain",
      "Rest and elevate the affected joint when seated or lying down",
      "Apply a cold pack wrapped in a cloth for 15–20 minutes at a time to help soothe swelling",
      "Consider using a supportive brace or comfortable footwear if walking is necessary"
    ],
    medication: "Do not start prescription painkillers, muscle relaxants, or anti-inflammatory drugs without a doctor's prescription. For mild discomfort, follow package directions for standard OTC pain relievers that are safe for your personal health profile.",
    safety: "Seek prompt medical care if you become unable to bear weight, if the joint looks visibly deformed, or if pain is accompanied by fever, skin redness with warmth, severe numbness, or tingling."
  },
  Cardiology: {
    specialty: "Cardiology",
    department: "Cardiology",
    docKeywords: ["Cardiology", "Cardiologist", "Heart", "Cardiac"],
    bodyParts: ["chest", "heart", "pulse", "blood pressure", "arm", "jaw"],
    possibleCauses: [
      "Cardiovascular strain, hypertension, or ischemic changes",
      "Cardiac arrhythmia or palpitations",
      "Non-cardiac chest wall strain or costochondritis"
    ],
    rationale: "Cardiovascular symptoms such as chest tightness, palpitations, or exertional shortness of breath can have multiple potential causes. A clinical evaluation by a **Cardiologist** is recommended to thoroughly assess your heart health.",
    meanwhile: [
      "Rest immediately in a comfortable, seated or semi-reclined posture",
      "Avoid strenuous physical exertion, heavy lifting, or sudden movements",
      "Refrain from caffeine, tobacco, alcohol, or stimulant intake",
      "Practice calm, rhythmic breathing while monitoring your pulse"
    ],
    medication: "No prescription heart or blood pressure medication should be started or altered without a physician's explicit guidance.",
    safety: "Seek urgent emergency medical care immediately (call 911 / 112) if you experience crushing chest pain, pain radiating to the left arm or jaw, severe shortness of breath, dizziness, or loss of consciousness."
  },
  Dermatology: {
    specialty: "Dermatology",
    department: "Dermatology",
    docKeywords: ["Dermatology", "Dermatologist", "Skin"],
    bodyParts: ["skin", "face", "scalp", "arm", "leg", "hands", "feet", "body"],
    possibleCauses: [
      "Contact dermatitis or allergic skin reaction",
      "Eczematous inflammation or dry skin barrier disruption",
      "Psoriasis, fungal irritation, or localized infection"
    ],
    rationale: "Cutaneous symptoms such as skin rashes, persistent itching, swelling, or redness can stem from various dermatological conditions. An evaluation by a **Dermatologist** is recommended for accurate examination.",
    meanwhile: [
      "Avoid scratching or rubbing the affected skin to prevent secondary irritation or infection",
      "Cleanse with lukewarm water and a mild, fragrance-free cleanser",
      "Apply a gentle, fragrance-free emollient or barrier moisturizer",
      "Avoid harsh soaps, detergents, hot showers, or unverified home remedies"
    ],
    medication: "Do not apply prescription steroid creams or topical antibiotics without a physician's evaluation.",
    safety: "Seek emergency medical care if the rash spreads rapidly, forms severe blisters, or is accompanied by difficulty breathing, facial/lip swelling, or high fever."
  },
  Pediatrics: {
    specialty: "Pediatrics",
    department: "Pediatrics",
    docKeywords: ["Pediatrics", "Pediatrician", "Neonatal", "Child"],
    bodyParts: ["child", "baby", "infant", "toddler", "kid"],
    possibleCauses: [
      "Pediatric viral illness or fever",
      "Childhood respiratory or gastrointestinal infection",
      "Allergic reaction or childhood developmental concerns"
    ],
    rationale: "Symptoms in infants, children, or adolescents require age-appropriate clinical assessment. A consultation with a **Pediatrician** is recommended.",
    meanwhile: [
      "Ensure the child remains well-hydrated with regular sips of fluids or oral rehydration solution",
      "Keep the child comfortable in a well-ventilated room with lightweight clothing",
      "Encourage quiet rest and monitor body temperature and fluid intake regularly"
    ],
    medication: "Never give aspirin to children or teenagers. Follow package instructions strictly for pediatric OTC medications based on weight and age, or consult a pharmacist.",
    safety: "Seek emergency pediatric care immediately if the child shows difficulty breathing, extreme lethargy, inability to keep fluids down, persistent high fever, or a stiff neck."
  },
  Gastroenterology: {
    specialty: "Gastroenterology",
    department: "Gastroenterology",
    docKeywords: ["Gastroenterology", "Gastroenterologist", "Digestive", "Gastric", "Hepatology"],
    bodyParts: ["stomach", "abdomen", "belly", "bowel", "gut", "esophagus"],
    possibleCauses: [
      "Gastroesophageal reflux (GERD) or gastritis",
      "Functional dyspepsia or dietary intolerance",
      "Irritable bowel syndrome or localized gastrointestinal irritation"
    ],
    rationale: "Digestive complaints such as persistent abdominal discomfort, acid reflux, bloating, or bowel irregularity can have multiple causes. A **Gastroenterologist** consultation is recommended.",
    meanwhile: [
      "Consume smaller, lighter meals and avoid lying down for at least 2–3 hours after eating",
      "Stay hydrated with small, frequent sips of water or electrolyte broths",
      "Avoid spicy, greasy, highly acidic foods, caffeine, and alcohol",
      "Keep a food and symptom diary to help identify possible trigger foods"
    ],
    medication: "Do not start prescription stomach medications without physician guidance. Basic OTC antacids may provide temporary relief if suitable for you.",
    safety: "Seek emergency medical attention if you develop severe sudden abdominal pain, persistent vomiting, black or bloody stools, or signs of severe dehydration."
  },
  Pulmonology: {
    specialty: "Pulmonology",
    department: "Pulmonology",
    docKeywords: ["Pulmonology", "Pulmonologist", "Respiratory", "Chest", "Lungs"],
    bodyParts: ["lungs", "chest", "throat", "airways", "breath"],
    possibleCauses: [
      "Bronchial hyperreactivity, asthma, or bronchospasm",
      "Respiratory tract infection or bronchitis",
      "Environmental allergy or chronic pulmonary irritation"
    ],
    rationale: "Respiratory symptoms such as persistent cough, wheezing, or shortness of breath can have several causes. An evaluation by a **Pulmonologist** is recommended.",
    meanwhile: [
      "Stay well-hydrated with warm fluids to help soothe the respiratory tract",
      "Get plenty of rest and avoid physical overexertion",
      "Avoid smoke, dust, cold air, strong chemical fumes, and known allergens",
      "Use a cool-mist humidifier or warm steam inhalation in a well-ventilated room"
    ],
    medication: "Do not use prescription inhalers, steroids, or antibiotics without a physician's prescription.",
    safety: "Seek emergency medical attention immediately if you experience severe shortness of breath, inability to speak in full sentences, chest retractions, or bluish lips/fingertips."
  },
  Neurology: {
    specialty: "Neurology",
    department: "Neurology",
    docKeywords: ["Neurology", "Neurologist", "Neuro", "Brain"],
    bodyParts: ["head", "brain", "nerves", "neck", "face", "limbs"],
    possibleCauses: [
      "Tension headache, migraine, or vascular headache",
      "Cervical nerve irritation or peripheral neuropathy",
      "Vestibular disturbance or benign positional vertigo"
    ],
    rationale: "Neurological symptoms such as recurrent headaches, nerve tingling, numbness, or dizziness can have several underlying causes. A consultation with a **Neurologist** is recommended.",
    meanwhile: [
      "Rest in a quiet, dark, and calm room away from bright screens and loud sounds",
      "Stay adequately hydrated and maintain regular meal schedules",
      "Apply a cool cloth or gentle warm compress to the forehead or neck",
      "Maintain a headache and symptom diary noting duration, intensity, and triggers"
    ],
    medication: "No prescription neurological medications, triptans, or sedatives should be taken without a doctor's examination.",
    safety: "Seek immediate emergency care (call 911 / 112) if you experience a sudden 'thunderclap' headache, facial droop, arm weakness, slurred speech, confusion, or sudden vision loss."
  },
  ENT: {
    specialty: "ENT",
    department: "ENT",
    docKeywords: ["ENT", "Otolaryngologist", "Head and Neck", "Ear", "Nose", "Throat"],
    bodyParts: ["ear", "nose", "throat", "sinus", "tonsil", "voice"],
    possibleCauses: [
      "Sinusitis, allergic rhinitis, or nasal congestion",
      "Pharyngitis, tonsillar inflammation, or vocal strain",
      "Eustachian tube dysfunction or localized ear canal irritation"
    ],
    rationale: "Ear, nose, throat, or sinus symptoms can have various causes. An evaluation by an **ENT Specialist (Otolaryngologist)** is recommended.",
    meanwhile: [
      "Stay hydrated with warm water, herbal teas, or clear broths",
      "Perform gentle saline nasal rinses or warm saltwater gargles",
      "Rest your voice if hoarseness or throat discomfort is present",
      "Avoid exposure to secondhand smoke, dust, and dry environments"
    ],
    medication: "Do not use prescription antibiotic ear drops or oral antibiotics without an in-person examination.",
    safety: "Seek urgent medical care if you develop difficulty swallowing or breathing, severe ear swelling, high fever with neck stiffness, or sudden hearing loss."
  },
  Ophthalmology: {
    specialty: "Ophthalmology",
    department: "Ophthalmology",
    docKeywords: ["Ophthalmology", "Ophthalmologist", "Eye", "Vision"],
    bodyParts: ["eye", "eyeball", "eyelid", "vision"],
    possibleCauses: [
      "Digital eye strain or dry eye syndrome",
      "Allergic conjunctivitis or surface irritation",
      "Refractive error or localized ocular inflammation"
    ],
    rationale: "Visual symptoms and eye discomfort can have multiple causes. An evaluation by an **Ophthalmologist** is recommended.",
    meanwhile: [
      "Avoid rubbing or touching your eyes",
      "Remove contact lenses immediately and wear glasses until evaluated",
      "Take frequent screen breaks following the 20-20-20 rule",
      "Use preservative-free artificial tear lubricating drops if eyes feel dry"
    ],
    medication: "Do not use prescription steroid or antibiotic eye drops without an eye doctor's slit-lamp examination.",
    safety: "Seek emergency eye care immediately if you experience sudden vision loss, flashes of light, floaters, severe eye pain, or foreign object / chemical exposure."
  },
  GeneralMedicine: {
    specialty: "General Medicine",
    department: "General Medicine",
    docKeywords: ["General Medicine", "General Physician", "Internal Medicine", "Family Medicine"],
    bodyParts: ["whole body", "general", "body"],
    possibleCauses: [
      "Viral syndrome, seasonal flu, or upper respiratory infection",
      "General fatigue, dehydration, or physical exhaustion",
      "Systemic inflammation or nutritional/lifestyle factors"
    ],
    rationale: "General systemic symptoms such as fatigue, mild fever, or non-specific discomfort can have several causes. An initial consultation with a **General Physician** is recommended for a comprehensive medical assessment.",
    meanwhile: [
      "Prioritize restful sleep and allow your body adequate recovery time",
      "Maintain hydration with plenty of water, electrolyte drinks, and warm broths",
      "Eat light, easily digestible, and nutritious meals",
      "Monitor your temperature and symptom progression"
    ],
    medication: "No prescription medications should be started without a physician's advice. Follow package directions for standard OTC fever/pain relievers if suitable for you.",
    safety: "Seek prompt medical care if symptoms worsen significantly, persist beyond several days, or if high fever, severe weakness, or shortness of breath develop."
  }
};

// Extract Detailed Clinical Context from Message and Multi-Turn Conversation
const extractClinicalContext = (userText, conversation = []) => {
  const currentText = (userText || "").toLowerCase();
  let fullConversationText = currentText;

  if (Array.isArray(conversation) && conversation.length > 0) {
    const prior = conversation
      .filter((c) => c && (c.sender === "user" || !c.sender))
      .map((c) => (c.text || c.message || "").toLowerCase())
      .join(" ");
    fullConversationText = `${prior} ${currentText}`;
  }

  // 1. Red-Flag Emergency Detection
  const emergencyPatterns = [
    "severe chest pain", "difficulty breathing", "cannot breathe", "can't breathe",
    "gasping for air", "trouble breathing", "crushing chest pain", "radiating to arm",
    "radiating to left arm", "radiating to jaw", "sudden weakness", "weakness on one side",
    "slurred speech", "facial droop", "loss of consciousness", "unconscious",
    "passed out", "severe bleeding", "uncontrolled bleeding", "anaphylaxis",
    "severe allergic reaction", "major trauma", "seizure", "coughing blood"
  ];

  const isEmergency = emergencyPatterns.some((pattern) =>
    currentText.includes(pattern) || fullConversationText.includes(pattern)
  );

  if (isEmergency) {
    return {
      isMedicalInquiry: true,
      isEmergency: true,
      specialty: "Emergency Medicine",
      department: "Emergency Medicine",
      emergencyMessage: "These symptoms indicate a potential medical emergency that requires immediate emergency evaluation.",
    };
  }

  // 2. Doctor Directory Query Detection
  const doctorQueryPatterns = [
    "which doctor", "available doctor", "doctors available", "who is available",
    "show doctors", "list doctors", "find a doctor", "doctor list", "see a doctor",
    "which specialist", "what doctor", "who can i see", "recommend a doctor",
    "appointment with doctor", "book a doctor"
  ];
  const isDoctorInquiry = doctorQueryPatterns.some((p) => currentText.includes(p));

  // 3. Extract Duration
  let duration = "";
  const durationMatch = fullConversationText.match(/(\d+|one|two|three|four|five|six|seven|several|few)\s+(day|days|week|weeks|month|months|year|years|hour|hours)/i);
  if (durationMatch) {
    duration = durationMatch[0];
  } else if (fullConversationText.includes("chronic") || fullConversationText.includes("persistent") || fullConversationText.includes("long time")) {
    duration = "persistent";
  }

  // 4. Extract Severity
  let severity = "moderate";
  if (fullConversationText.includes("severe") || fullConversationText.includes("unbearable") || fullConversationText.includes("extreme") || fullConversationText.includes("intense")) {
    severity = "severe";
  } else if (fullConversationText.includes("mild") || fullConversationText.includes("slight") || fullConversationText.includes("minor")) {
    severity = "mild";
  }

  // 5. Extract Aggravating Factors
  const aggravatingFactors = [];
  if (fullConversationText.includes("stair") || fullConversationText.includes("climbing")) aggravatingFactors.push("climbing stairs");
  if (fullConversationText.includes("walking") || fullConversationText.includes("running")) aggravatingFactors.push("walking / running");
  if (fullConversationText.includes("bending") || fullConversationText.includes("lifting")) aggravatingFactors.push("bending / lifting");
  if (fullConversationText.includes("eating") || fullConversationText.includes("after meal") || fullConversationText.includes("after food")) aggravatingFactors.push("after meals");
  if (fullConversationText.includes("lying down") || fullConversationText.includes("at night")) aggravatingFactors.push("lying down / at night");

  // 6. Extract Associated Symptoms
  const associatedSymptoms = [];
  if (fullConversationText.includes("swollen") || fullConversationText.includes("swelling")) associatedSymptoms.push("swelling / inflammation");
  if (fullConversationText.includes("stiffness") || fullConversationText.includes("stiff")) associatedSymptoms.push("joint / muscle stiffness");
  if (fullConversationText.includes("nausea") || fullConversationText.includes("vomit")) associatedSymptoms.push("nausea / vomiting");
  if (fullConversationText.includes("fever") || fullConversationText.includes("chills")) associatedSymptoms.push("fever / chills");
  if (fullConversationText.includes("dizzy") || fullConversationText.includes("dizziness")) associatedSymptoms.push("dizziness / lightheadedness");
  if (fullConversationText.includes("rash") || fullConversationText.includes("itch")) associatedSymptoms.push("skin rash / itching");

  // 7. Clinical Specialty Determination
  // Give high priority to primary symptom markers in current message first, then combined conversation
  const determineSpecialty = (text) => {
    if (text.includes("rash") || text.includes("skin") || text.includes("itch") || text.includes("eczema") || text.includes("psoriasis") || text.includes("dermatitis") || text.includes("acne") || text.includes("hives") || text.includes("dermatol")) {
      return SPECIALTY_PROFILES.Dermatology;
    }
    if (text.includes("knee") || text.includes("back pain") || text.includes("joint") || text.includes("bone") || text.includes("fracture") || text.includes("ortho") || text.includes("spine") || text.includes("shoulder") || text.includes("arthritis") || text.includes("sprain") || text.includes("stair")) {
      return SPECIALTY_PROFILES.Orthopedics;
    }
    if (text.includes("heart") || text.includes("chest") || text.includes("cardio") || text.includes("palpitation") || text.includes("angina") || text.includes("blood pressure") || text.includes("bp") || text.includes("cardiac")) {
      return SPECIALTY_PROFILES.Cardiology;
    }
    if (text.includes("stomach") || text.includes("gastric") || text.includes("abdominal") || text.includes("acid") || text.includes("reflux") || text.includes("diarrhea") || text.includes("constipation") || text.includes("nausea") || text.includes("gerd") || text.includes("gastro")) {
      return SPECIALTY_PROFILES.Gastroenterology;
    }
    if (text.includes("lung") || text.includes("cough") || text.includes("breath") || text.includes("wheez") || text.includes("asthma") || text.includes("pulmon") || text.includes("bronch")) {
      return SPECIALTY_PROFILES.Pulmonology;
    }
    if (text.includes("headache") || text.includes("migraine") || text.includes("seizure") || text.includes("numbness") || text.includes("tingling") || text.includes("nerve") || text.includes("dizzy") || text.includes("vertigo") || text.includes("neurolog")) {
      return SPECIALTY_PROFILES.Neurology;
    }
    if (text.includes("ear") || text.includes("nose") || text.includes("throat") || text.includes("sinus") || text.includes("hearing") || text.includes("tonsil") || text.includes("tinnitus") || text.includes("ent")) {
      return SPECIALTY_PROFILES.ENT;
    }
    if (text.includes("eye") || text.includes("vision") || text.includes("blur") || text.includes("glaucoma") || text.includes("cataract") || text.includes("ophthal")) {
      return SPECIALTY_PROFILES.Ophthalmology;
    }
    if (text.includes("child") || text.includes("baby") || text.includes("infant") || text.includes("toddler") || text.includes("kid") || text.includes("pediatric")) {
      return SPECIALTY_PROFILES.Pediatrics;
    }
    if (text.includes("fever") || text.includes("weakness") || text.includes("fatigue") || text.includes("flu") || text.includes("cold") || text.includes("sick") || text.includes("unwell") || text.includes("checkup") || text.includes("physician") || text.includes("general")) {
      return SPECIALTY_PROFILES.GeneralMedicine;
    }
    return null;
  };

  let matchedProfile = determineSpecialty(currentText) || determineSpecialty(fullConversationText);

  if (!matchedProfile && isDoctorInquiry) {
    matchedProfile = SPECIALTY_PROFILES.GeneralMedicine;
  }

  if (matchedProfile) {
    return {
      isMedicalInquiry: true,
      isEmergency: false,
      isDoctorInquiry,
      profile: matchedProfile,
      specialty: matchedProfile.specialty,
      department: matchedProfile.department,
      keywords: matchedProfile.docKeywords,
      duration,
      severity,
      aggravatingFactors,
      associatedSymptoms,
    };
  }

  if (isDoctorInquiry) {
    return {
      isMedicalInquiry: true,
      isEmergency: false,
      isGeneralDoctorList: true,
      profile: SPECIALTY_PROFILES.GeneralMedicine,
      specialty: "General Medicine",
      department: "General Medicine",
      keywords: ["General Medicine", "Cardiology", "Orthopedics", "Pediatrics"],
    };
  }

  // Non-medical greeting or query
  return {
    isMedicalInquiry: false,
    isEmergency: false,
  };
};

const ruleBasedChatFallback = (userText, conversation, allDoctors) => {
  // Step 1: Clinical Context Analysis
  const context = extractClinicalContext(userText, conversation);

  // Red-Flag Emergency Response
  if (context.isEmergency) {
    const emergencyText = `🚨 **EMERGENCY MEDICAL WARNING**

${context.emergencyMessage || "These symptoms require urgent medical attention."}

**Please take immediate action:**
• **Call your local emergency hotline (911 / 112 / ambulance)** or visit the nearest Hospital Emergency Room immediately.
• **Do not wait for a regular doctor appointment or an online response.**
• Do not attempt to drive yourself if experiencing severe chest pain, breathing difficulty, or dizziness.

*Our Hospital Emergency & Trauma Care Department is open 24/7.*

---
*Disclaimer: This AI Assistant provides emergency guidance only and does not replace acute clinical triage or diagnosis.*`;

    return {
      text: emergencyText,
      specialty: "Emergency Medicine",
      isEmergency: true,
      recommendations: [],
      meanwhileGuidance: ["Seek emergency medical attention immediately", "Do not drive yourself", "Remain seated in a safe position"],
      medicationNotice: "No medications should be initiated without direct emergency medical supervision.",
      safetyWarning: "Immediate emergency department evaluation required.",
      disclaimer: "Informational only • Seek emergency care immediately for acute symptoms.",
    };
  }

  // Non-Medical / Greeting Response
  if (!context.isMedicalInquiry) {
    const generalReply = `Hello! I am your **HMS Clinical Health Assistant**. 

You can:
• Describe any symptoms you are experiencing (e.g. knee pain, persistent cough, skin rash).
• Ask which medical specialist is most appropriate for your health concern.
• Find available doctors in our hospital and schedule a consultation.

How can I assist you today?`;

    return {
      text: generalReply,
      specialty: null,
      isEmergency: false,
      recommendations: [],
      meanwhileGuidance: [],
      medicationNotice: null,
      safetyWarning: null,
      disclaimer: "Informational only • Does not replace in-person clinical diagnosis.",
    };
  }

  // Step 2: Match Doctors by specialty keywords
  const targetSpecialty = (context.specialty || "").toLowerCase();
  const targetDept = (context.department || "").toLowerCase();
  const keywords = Array.isArray(context.keywords) ? context.keywords.map((k) => String(k).toLowerCase()) : [];

  let matchedDoctors = [];
  if (context.isGeneralDoctorList) {
    matchedDoctors = allDoctors.filter((doc) => doc.available !== false);
  } else {
    matchedDoctors = allDoctors.filter((doc) => {
      const docSpec = (doc.specialization || "").toLowerCase();
      const docDept = (doc.department || "").toLowerCase();
      const docName = `${doc.firstName || ""} ${doc.lastName || ""}`.toLowerCase();

      const matchesSpecialty = targetSpecialty && (docSpec.includes(targetSpecialty) || targetSpecialty.includes(docSpec));
      const matchesDept = targetDept && (docDept.includes(targetDept) || targetDept.includes(docDept));
      const matchesKeyword = keywords.some((kw) => kw && (docSpec.includes(kw) || docDept.includes(kw) || docName.includes(kw)));

      return matchesSpecialty || matchesDept || matchesKeyword;
    });
  }

  if (matchedDoctors.length === 0 && allDoctors.length > 0) {
    matchedDoctors = allDoctors.filter((doc) =>
      doc.available !== false &&
      (doc.specialization?.toLowerCase().includes("general") || doc.department?.toLowerCase().includes("medicine"))
    );
    if (matchedDoctors.length === 0) {
      matchedDoctors = allDoctors.slice(0, 4);
    }
  }

  const sortedDoctors = matchedDoctors.sort((a, b) => {
    if (a.available === b.available) {
      return (b.experience || 0) - (a.experience || 0);
    }
    return a.available ? -1 : 1;
  });

  const topDoctors = sortedDoctors.slice(0, 4);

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

  const profile = context.profile || SPECIALTY_PROFILES.GeneralMedicine;
  const specialtyTitle = profile.specialty;

  let explanationIntro = `### Clinical Symptom Analysis\nYour reported symptoms may be consistent with several conditions.\n\n`;

  if (profile.possibleCauses && profile.possibleCauses.length > 0) {
    explanationIntro += `**Possible Considerations (Not a Confirmed Diagnosis):**\n`;
    profile.possibleCauses.forEach((cause) => {
      explanationIntro += `• ${cause}\n`;
    });
    explanationIntro += `\n`;
  }

  if (context.duration || (context.aggravatingFactors && context.aggravatingFactors.length > 0) || (context.associatedSymptoms && context.associatedSymptoms.length > 0)) {
    explanationIntro += `**Context Factors Noted:**\n`;
    if (context.duration) explanationIntro += `• **Duration:** ${context.duration}\n`;
    if (context.severity) explanationIntro += `• **Reported Severity:** ${context.severity}\n`;
    if (context.aggravatingFactors.length > 0) explanationIntro += `• **Aggravating Activities:** ${context.aggravatingFactors.join(", ")}\n`;
    if (context.associatedSymptoms.length > 0) explanationIntro += `• **Associated Signs:** ${context.associatedSymptoms.join(", ")}\n`;
    explanationIntro += `\n`;
  }

  explanationIntro += `### Recommended Specialty\nBased on the symptoms described, **${specialtyTitle}** is the appropriate medical specialty. A qualified doctor should examine you in person and perform any necessary diagnostic tests for an accurate diagnosis.\n\n`;

  let doctorsSection = `### Available ${specialtyTitle} Doctors (Hospital Database)\n`;
  if (topDoctors.length > 0) {
    const availableDocs = topDoctors.filter((d) => d.available !== false);
    const unavailableDocs = topDoctors.filter((d) => d.available === false);

    if (availableDocs.length > 0) {
      availableDocs.forEach((doc, i) => {
        doctorsSection += `${i + 1}. **Dr. ${doc.firstName} ${doc.lastName}** — *${doc.specialization}*\n`;
        doctorsSection += `   • **Experience:** ${doc.experience} years • ${doc.qualification}\n`;
        doctorsSection += `   • **Department:** ${doc.department}\n`;
        doctorsSection += `   • **Status:** Available for booking today\n\n`;
      });
    }

    if (unavailableDocs.length > 0) {
      doctorsSection += `*Other Specialists in this department (Currently on leave / Busy):*\n`;
      unavailableDocs.forEach((doc) => {
        doctorsSection += `• Dr. ${doc.firstName} ${doc.lastName} (${doc.specialization})\n`;
      });
      doctorsSection += `\n`;
    }
  } else {
    doctorsSection += `There are currently no open slots in ${specialtyTitle}. You may schedule an evaluation with a **General Physician** who can examine you and provide an internal hospital referral.\n\n`;
  }

  let meanwhileSection = `### What You Can Do Meanwhile\n`;
  profile.meanwhile.forEach((pt) => {
    meanwhileSection += `• ${pt}\n`;
  });
  meanwhileSection += `\n`;

  const medSection = `### Medication Safety\n${profile.medication}\n\n`;
  const safetySection = `### Safety Warning & Urgent Care\n${profile.safety}\n\n`;
  const disclaimerSection = `---\n*Disclaimer: This analysis is for educational and guidance purposes only and does not constitute a confirmed medical diagnosis. Please consult a licensed medical professional for personal clinical assessment.*`;

  const fullResponseText = `${explanationIntro}${doctorsSection}${meanwhileSection}${medSection}${safetySection}${disclaimerSection}`;

  return {
    text: fullResponseText,
    specialty: specialtyTitle,
    isEmergency: false,
    recommendations: structuredRecommendations,
    meanwhileGuidance: profile.meanwhile,
    medicationNotice: profile.medication,
    safetyWarning: profile.safety,
    disclaimer: "Informational only • Does not replace clinical diagnosis.",
  };
};

export const chatWithAi = async (input, userToken) => {
  const userText = input.message || input.prompt || input.symptoms || "";
  const conversation = Array.isArray(input.conversation) ? input.conversation : [];

  // Fetch verified doctors from live Doctor Service
  const allDoctors = await fetchDoctorsFromService(userToken);

  // 1. Primary Engine: Google Gemini 3.6 Flash LLM
  try {
    const conversationHistoryText = conversation
      .slice(-6)
      .map((c) => `${c.sender === "user" ? "Patient" : "Assistant"}: ${c.text || ""}`)
      .join("\n");

    const prompt = `You are an intelligent, empathetic Clinical AI Assistant for the Hospital Management System.
Patient conversation history:
${conversationHistoryText || "(No previous messages)"}

Current Patient Message:
"${userText}"

Instructions:
1. Provide a compassionate, clinically sound, concise, and structured response in Markdown (aim for 150-250 words so the patient receives prompt guidance).
   - If the patient describes symptoms: explain potential causes in patient-friendly terms (non-diagnostic), practical self-care / meanwhile actions, and red-flag warning signs that require emergency attention.
   - If the patient asks about medications, safety, diet, disease prevention, appointments, or general health: answer directly and clearly with safe guidance.
   - If the patient is merely greeting: greet them warmly and offer specific examples of how you can assist them.
2. At the very end of your response, output a single JSON block wrapped in \`\`\`json ... \`\`\` with:
{
  "isEmergency": boolean (true if symptoms describe life-threatening emergency e.g. severe chest pain radiating to arm, acute shortness of breath, sudden facial droop or weakness, severe trauma, anaphylaxis),
  "specialty": string or null (primary medical specialty recommended for in-person evaluation, e.g. "Cardiology", "Orthopedics", "Dermatology", "Neurology", "Pediatrics", "Gastroenterology", "Pulmonology", "ENT", "Ophthalmology", "General Medicine", etc.),
  "meanwhileGuidance": array of 2-4 practical advice strings,
  "medicationNotice": string or null (short note on medication safety or warnings),
  "safetyWarning": string or null (urgent warning signs)
}`;

    const geminiRaw = await askAi(prompt);
    if (geminiRaw && geminiRaw.trim().length > 0) {
      let structuredData = {
        isEmergency: false,
        specialty: null,
        meanwhileGuidance: [],
        medicationNotice: null,
        safetyWarning: null,
      };

      let cleanedMarkdown = geminiRaw;
      const jsonMatch = geminiRaw.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        try {
          structuredData = JSON.parse(jsonMatch[1]);
          cleanedMarkdown = geminiRaw.replace(/```json\s*[\s\S]*?\s*```/, "").trim();
        } catch (e) {
          console.warn("[AI Service] Could not parse JSON block from Gemini output:", e.message);
        }
      }

      // Step 3: Match real doctors from the database based on detected specialty
      const targetSpecialty = (structuredData.specialty || "").toLowerCase().trim();
      let matchedDoctors = [];

      if (targetSpecialty) {
        matchedDoctors = allDoctors.filter((doc) => {
          const docSpec = (doc.specialization || "").toLowerCase();
          const docDept = (doc.department || "").toLowerCase();
          return (
            docSpec.includes(targetSpecialty) ||
            targetSpecialty.includes(docSpec) ||
            docDept.includes(targetSpecialty) ||
            targetSpecialty.includes(docDept)
          );
        });
      }

      // If no direct specialty match but it was a clinical inquiry, match General Medicine or top available doctors
      if (matchedDoctors.length === 0 && targetSpecialty && allDoctors.length > 0) {
        matchedDoctors = allDoctors.filter((doc) =>
          doc.available !== false &&
          (doc.specialization?.toLowerCase().includes("general") || doc.department?.toLowerCase().includes("medicine"))
        );
        if (matchedDoctors.length === 0) {
          matchedDoctors = allDoctors.slice(0, 4);
        }
      }

      // Sort available first, then experience
      const sortedDocs = matchedDoctors.sort((a, b) => {
        if (a.available === b.available) {
          return (b.experience || 0) - (a.experience || 0);
        }
        return a.available ? -1 : 1;
      });

      const topDoctors = sortedDocs.slice(0, 4);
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

      return {
        text: cleanedMarkdown,
        specialty: structuredData.specialty || null,
        isEmergency: Boolean(structuredData.isEmergency),
        recommendations: structuredRecommendations,
        meanwhileGuidance: Array.isArray(structuredData.meanwhileGuidance) ? structuredData.meanwhileGuidance : [],
        medicationNotice: structuredData.medicationNotice || null,
        safetyWarning: structuredData.safetyWarning || null,
        disclaimer: "Informational guidance • Doctor recommendations from live database • Non-diagnostic.",
      };
    }
  } catch (aiErr) {
    console.warn("[AI Service] Gemini call failed, using rule-based clinical engine:", aiErr.message);
  }

  // 2. Resilient Fallback Engine
  return ruleBasedChatFallback(userText, conversation, allDoctors);
};