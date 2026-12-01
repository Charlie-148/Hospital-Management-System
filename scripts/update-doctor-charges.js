import mongoose from "mongoose";

const MONGO_URI = "mongodb+srv://suryansh9088_db_user:13e4SgdTP5Pcjdri@cluster0.mnd7c5i.mongodb.net/doctor-db?retryWrites=true&w=majority";

async function updateDoctorCharges() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to doctor-db...");

    const Doctor = mongoose.model(
      "Doctor",
      new mongoose.Schema({}, { strict: false }),
      "doctors"
    );

    const doctors = await Doctor.find({});
    console.log(`Found ${doctors.length} doctors. Updating appointmentCharges...`);

    let updated = 0;
    for (let i = 0; i < doctors.length; i++) {
      const doc = doctors[i];
      let exp = doc.get("experience");
      if (typeof exp !== "number" || exp < 0) {
        exp = 2 + (i % 25); // distribute experience between 2 and 26 years if missing
        doc.set("experience", exp);
      }
      // Calculate rate based on experience from $5 to $30
      // 0-1 yr: $5-$6, 15 yrs: ~$18, 30+ yrs: $30
      const calculatedFee = Math.round(5 + (Math.min(exp, 30) / 30) * 25);
      const fee = Math.max(5, Math.min(30, calculatedFee));
      doc.set("appointmentCharges", fee);
      await doc.save();
      updated++;
    }

    console.log(`Successfully updated ${updated} doctors with experience-based appointmentCharges ($5 - $30)!`);
    await mongoose.disconnect();
  } catch (err) {
    console.error("Update failed:", err.message);
  }
}

updateDoctorCharges();

