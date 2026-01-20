import { storage } from "../server/storage";
import { type InsertService } from "@shared/schema";

const servicesToSeed: InsertService[] = [
    {
        name: "General Nurse Visit",
        description: "Comprehensive health checkup at home by certified nurses",
        category: "checkup",
        basePrice: 499,
        duration: "45-60 min",
        icon: "stethoscope",
        prescriptionRequired: false,
        requiredMaterials: ["Gloves", "Alcohol Swabs", "Digital Thermometer"],
        mandatoryVitals: ["BP", "Pulse", "Temperature", "Oxygen"],
        mandatoryActivities: ["Patient History Review", "Physical Examination"],
        mandatoryConsumables: ["Surgical Mask", "Disposable Gloves"],
        active: true,
        popular: true
    },
    {
        name: "IV Injection & Drip",
        description: "IV cannulation, glucose/saline drip administration",
        category: "injection",
        basePrice: 599,
        duration: "30-90 min",
        icon: "droplet",
        prescriptionRequired: true,
        requiredMaterials: ["IV Set", "Cannula (20G/22G)", "Adhesive Tape"],
        mandatoryVitals: ["BP", "Pulse", "Temperature"],
        mandatoryActivities: ["Cannulation", "Drip Monitoring", "Post-IV Observation"],
        mandatoryConsumables: ["Cannula", "IV Set", "NS/RL Bottle"],
        active: true,
        popular: true
    },
    {
        name: "Wound Dressing",
        description: "Professional wound cleaning and sterile dressing",
        category: "care",
        basePrice: 399,
        duration: "20-40 min",
        icon: "bandage",
        prescriptionRequired: false,
        requiredMaterials: ["Sterile Gauze", "Micropore Tape", "Normal Saline"],
        mandatoryVitals: ["Pulse", "Temperature"],
        mandatoryActivities: ["Wound Cleaning", " Sterile Dressing Application"],
        mandatoryConsumables: ["Sterile Gauze", "Bandage", "Antiseptic"],
        active: true,
        popular: true
    },
    {
        name: "IM/SC Injection",
        description: "Intramuscular or subcutaneous injections",
        category: "injection",
        basePrice: 299,
        duration: "15-20 min",
        icon: "syringe",
        prescriptionRequired: true,
        requiredMaterials: ["Syringe (2ml/5ml)", "Needle", "Alcohol Swab"],
        mandatoryVitals: ["Pulse"],
        mandatoryActivities: ["Injection Administration", "Site Observation"],
        mandatoryConsumables: ["Syringe", "Alcohol Swab"],
        active: true,
        popular: false
    },
    {
        name: "Rabies Vaccination",
        description: "Post-exposure rabies vaccination series",
        category: "vaccine",
        basePrice: 799,
        duration: "20-30 min",
        icon: "shield",
        prescriptionRequired: true,
        requiredMaterials: ["Vaccine Vial", "Cold Pack", "Auto-disable Syringe"],
        mandatoryVitals: ["BP", "Temperature"],
        mandatoryActivities: ["Vaccine Administration", "Adverse Reaction Monitoring"],
        mandatoryConsumables: ["Syringe", "Cotton Ball"],
        active: true,
        popular: false
    }
];

async function seed() {
    console.log("Seeding services...");
    for (const service of servicesToSeed) {
        const created = await storage.createService(service);
        console.log(`Created service: ${created.name}`);
    }
    console.log("Seeding completed.");
}

seed().catch(console.error);
