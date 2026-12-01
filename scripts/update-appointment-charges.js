import mongoose from "mongoose";

const MONGO_URI = "mongodb+srv://suryansh9088_db_user:13e4SgdTP5Pcjdri@cluster0.mnd7c5i.mongodb.net/appointment-db?retryWrites=true&w=majority";

async function main() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB cluster...");

    const client = mongoose.connection.client;
    const apptColl = client.db("appointment-db").collection("appointments");
    const doctorColl = client.db("doctor-db").collection("doctors");

    const totalAppts = await apptColl.countDocuments();
    console.log(`Total appointments in DB: ${totalAppts}`);

    // Map all doctors to their appointmentCharges
    const doctors = await doctorColl.find({}).toArray();
    const doctorChargeMap = new Map();
    doctors.forEach((d) => {
      const charge = typeof d.appointmentCharges === "number" ? d.appointmentCharges : 15;
      doctorChargeMap.set(String(d._id), charge);
      if (d.userId) doctorChargeMap.set(String(d.userId), charge);
    });
    console.log(`Loaded ${doctors.length} doctors into rate map.`);

    const appts = await apptColl.find({}).toArray();
    let updated = 0;
    let clearedEmails = 0;

    for (const appt of appts) {
      const docIdStr = String(appt.doctorId || "");
      let charge = doctorChargeMap.get(docIdStr);
      if (!charge) {
        // Fallback between 10 and 25 based on ID hash
        charge = 10 + (parseInt(String(appt._id).slice(-2), 16) % 16);
      }
      charge = Math.max(5, Math.min(30, charge));

      const updateFields = {
        appointmentCharges: charge,
      };

      // Also clean up any patientEmail that was accidentally set to suryansh1807@gmail.com
      if (appt.patientEmail === "suryansh1807@gmail.com") {
        updateFields.patientEmail = "";
        clearedEmails++;
      }

      await apptColl.updateOne(
        { _id: appt._id },
        { $set: updateFields }
      );
      updated++;
    }

    console.log(`Successfully updated ${updated} appointments with appointmentCharges ($5 - $30)!`);
    console.log(`Cleared suryansh1807@gmail.com from ${clearedEmails} appointments.`);

    // Verify sample
    const sample = await apptColl.find({}).limit(5).toArray();
    console.log("\nSample updated appointments:");
    sample.forEach((a) => {
      console.log(`ID: ${a._id} | doctorId: ${a.doctorId} | appointmentCharges: $${a.appointmentCharges} | patientEmail: ${a.patientEmail || "(none)"}`);
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error("Migration failed:", err);
  }
}

main();

