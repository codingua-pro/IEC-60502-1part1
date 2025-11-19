document.addEventListener("DOMContentLoaded", () => {
    const conductorMaterial = document.getElementById("conductorMaterial");
    const numReducedCores = document.getElementById("numReducedCores");
    const reducedCoreCSA = document.getElementById("reducedCoreCSA");

    // Populate CSA options for both main and reduced cores based on conductor material
    conductorMaterial.addEventListener("change", () => {
        const selectedMaterial = conductorMaterial.value;
        populateCSAOptions("csa", selectedMaterial); // Main cores
        populateCSAOptions("reducedCoreCSA", selectedMaterial); // Reduced cores
    });

    // Initialize CSA options for main and reduced cores
    const initialMaterial = conductorMaterial.value;
    populateCSAOptions("csa", initialMaterial);
    populateCSAOptions("reducedCoreCSA", initialMaterial);

    // Enable/disable reduced core CSA based on number of reduced cores
    numReducedCores.addEventListener("change", (e) => {
        if (e.target.value === "0") {
            reducedCoreCSA.disabled = true;
            reducedCoreCSA.value = "1.5"; // Clear value
        } else {
            reducedCoreCSA.disabled = false;
        }
    });

    // Perform cable calculations
    document.getElementById("calculate").addEventListener("click", calculateCable);
});

// Populate CSA options dynamically
function populateCSAOptions(elementId, material) {
    const element = document.getElementById(elementId);
    element.innerHTML = ""; // Clear previous options
    const csaOptions = material === "copper" ? getCopperSizes() : getAluminumSizes();
    csaOptions.forEach((size) => {
        const option = document.createElement("option");
        option.value = size;
        option.textContent = `${size}`;
        element.appendChild(option);
    });
}

// Copper and Aluminum sizes from IEC 60228
function getCopperSizes() {
    return [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630];
}

function getAluminumSizes() {
    return [10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630, 800, 1000];
}


//*********************************************************************************************************************************************************
//*********************************************************************************************************************************************************

// Main calculation function
function calculateCable() {
    const numCores = parseInt(document.getElementById("numCores").value);
    const conductorMaterial = document.getElementById("conductorMaterial").value;
    const coreShape = document.getElementById("coreShape").value; // Round or Sector
    const csa = parseFloat(document.getElementById("csa").value);
    const insulationMaterial = document.getElementById("insulationMaterial").value;
    const armourType = document.getElementById("armourType").value;
    const outerSheathMaterial = document.getElementById("outerSheathMaterial").value;
    const voltage = document.getElementById("voltage").value;
    const leadSheath = document.getElementById("leadSheath").value;

    const numReducedCores = parseInt(document.getElementById("numReducedCores").value);
    const reducedCoreCSA = parseFloat(document.getElementById("reducedCoreCSA").value) || 0;

//***********************************************************************************************
    const conductorDiameter = getConductorDiameter(csa); // Get diameter from Table A.1


    // Step 2: Conductor diameter for reduced core (if applicable)
    let reducedConductorDiameter = 0;
    if (numReducedCores > 0) {
        reducedConductorDiameter = getConductorDiameter(reducedCoreCSA);
    }

// Function to get conductor diameter from Table A.1

function getConductorDiameter(csa) {
    // Table A.1 - Fictitious diameter of conductor (IEC 60502-1)
    const diameterTable = {
        1.5: 1.4,
        2.5: 1.8,
        4: 2.3,
        6: 2.8,
        10: 3.6,
        16: 4.5,
        25: 5.6,
        35: 6.7,
        50: 8.0,
        70: 9.4,
        95: 11.0,
        120: 12.4,
        150: 13.8,
        185: 15.3,
        240: 17.5,
        300: 19.5,
        400: 22.6,
        500: 25.2,
        630: 28.3,
        800: 31.9,
        1000: 35.7
    };

    // Return the diameter from the table
    if (diameterTable[csa]) {
        return diameterTable[csa];
    }

    // Throw an error if the CSA is not found in the table
    throw new Error(`Conductor diameter not defined for CSA: ${csa} mm²`);
}




//********************************************************************************************************conductor BOM
    const { weight: weight1, wires: wires1, wireDiameter: wireDiameter1, conductorDiameter: conductorDiameter1, resistance: resistance1 } =
    calculateConductorWeight(conductorMaterial, coreShape, csa);

    const { weight: weight2, wires: wires2, wireDiameter: wireDiameter2, conductorDiameter: conductorDiameter2, resistance: resistance2 } =
    calculateConductorWeight(conductorMaterial, 'round', reducedCoreCSA);
    const reducedCoreWeight = numReducedCores > 0
        ? weight2 * numReducedCores
        : 0;

    const mainCoreWeight = weight1 * numCores;
    
    const totalConductorWeight = mainCoreWeight + reducedCoreWeight;

//****************************************MICA****************************************************************

    const micaTapeApplied = document.getElementById("micaTape").value; // Fetch mica tape selection

    // Calculate diameter after mica for both main and reduced cores
    const mainMicaLayer = calculateMicaLayer(conductorDiameter1, csa, micaTapeApplied);
    const reducedMicaLayer = calculateMicaLayer(conductorDiameter2, reducedCoreCSA, micaTapeApplied);

//*********************************************insulation***********************************************************

    // Step 2: Insulation thickness based on IEC 60502-1
    // Diameter after insulation1
    const insulationThickness1 = getInsulationThickness(csa, voltage, insulationMaterial);
    const insulationWeight = calculateInsulationWeight(insulationMaterial, conductorDiameter1, insulationThickness1, wires1, wireDiameter1);
    const Fict_diameterAfterInsulation = conductorDiameter + 2 * insulationThickness1;
    const ACT_diameterAfterInsulation = mainMicaLayer.updatedDiameter + 2 * insulationThickness1;


    // Diameter after insulation2
    const insulationThickness2 = getInsulationThickness(csa, voltage, insulationMaterial);
    const insulationWeight2 = calculateInsulationWeight(insulationMaterial, conductorDiameter2, insulationThickness2, wires2, wireDiameter2);
    const Fict_diameterAfterInsulation2 = reducedConductorDiameter + 2 * insulationThickness2;
    const ACT_diameterAfterInsulation2 = reducedConductorDiameter + 2 * insulationThickness2;

//***********************************************Assenbly*********************************************************

const fictitiousCoreDiameter = getFictitiousCoreDiameter(numCores,Fict_diameterAfterInsulation,numReducedCores,Fict_diameterAfterInsulation2);

//********************************************************************************************************
    // Step 3: Build BOM data
    const bomData = [
        { layer: "Conductor", material: conductorMaterial, weight: totalConductorWeight },
        { layer: "Insulation", material: insulationMaterial, weight: insulationWeight },
        { layer: "Insulation2", material: insulationMaterial, weight: insulationWeight2 },
        // Add more layers like insulation here in the future
    ];

    // Step 4: Populate BOM table
    populateBOMTable(bomData);

//********************************************************************************************************










    // Step 4: Inner covering thickness (applied if armour or lead is present)
    const innerCoveringThickness = (armourType !== "none" || leadSheath === "yes") ? getInnerCoveringThickness(fictitiousCoreDiameter) : 0;
    const diameterAfterInnerCovering = fictitiousCoreDiameter + 2 * innerCoveringThickness;

    // Step 5: Lead sheath thickness (if applied)
    const leadSheathThickness = leadSheath === "yes" ? 2.0 : 0;
    const diameterAfterLeadSheath = diameterAfterInnerCovering + 2 * leadSheathThickness;

    // Step 6: Separation sheath (only if lead and armour are both applied)
    const separationSheathThickness = (leadSheath === "yes" && armourType !== "none") ? 1.2 : 0;
    const diameterAfterSeparationSheath = diameterAfterLeadSheath + 2 * separationSheathThickness;

    // Step 7: Armour thickness (steel wire/tape)
    const armourThickness = getArmourThickness(armourType, diameterAfterSeparationSheath);
    const diameterAfterArmour = diameterAfterSeparationSheath + 2 * armourThickness;

    // Step 8: Outer sheath thickness
    const outerSheathThickness = getOuterSheathThickness(outerSheathMaterial, diameterAfterArmour);
    const finalDiameter = diameterAfterArmour + 2 * outerSheathThickness;

    // Build output
    let output = `
    Cable Design Details (IEC Compliance):
    ========================================
    
    **Main core:*********************************************************

    - Material: ${conductorMaterial.toUpperCase()} (IEC 60228)
    - Cross-Section Area: ${csa} mm²
    - Wires= ${wires1} X ${wireDiameter1} mm
    - Act_Diameter= ${conductorDiameter1} mm                  - Fict_Diameter: ${conductorDiameter.toFixed(2)} mm
    - Conductor Weight: ${mainCoreWeight.toFixed(2)} kg/km          - resistance= ${resistance1 }`;
    if (mainMicaLayer.micaApplied) {
        output += `

    - Mica Thickness: ${mainMicaLayer.micaThickness.toFixed(2)} mm
    - Mica Width: ${mainMicaLayer.micaWidth.toFixed(2)} mm
    - Diameter After Mica: ${mainMicaLayer.updatedDiameter.toFixed(2)} mm`;
    }
    output += `

    **Insulation_1:**

    - Material: ${insulationMaterial} (IEC 60502-1)
    - Thickness: ${insulationThickness1.toFixed(2)} mm
    - Act_D_Insulation1: ${ACT_diameterAfterInsulation.toFixed(2)} mm         Fict_D_Insulation1: ${Fict_diameterAfterInsulation.toFixed(2)} mm      
    `;
    
    if (numReducedCores > 0) {
        output += `

    **Reduced Conductor:*********************************************************

    - Number of Reduced Cores: ${numReducedCores}
    - Reduced Core CSA: ${reducedCoreCSA} mm²
    - Wires= ${wires2} X ${wireDiameter2} mm
    - Act_Diameter2= ${conductorDiameter2} mm                  - Fict_Diameter2: ${reducedConductorDiameter.toFixed(2)} mm
    - Conductor Weight: ${reducedCoreWeight.toFixed(2)} kg/km          - Conductor resistance= ${resistance2 }`;
    }
    if (reducedMicaLayer.micaApplied && numReducedCores > 0) {
        output += `

    - Reduced Diameter After Mica: ${reducedMicaLayer.updatedDiameter.toFixed(2)} mm
    - Mica Thickness: ${reducedMicaLayer.micaThickness.toFixed(2)} mm
    - Mica Width: ${reducedMicaLayer.micaWidth.toFixed(2)} mm`;
    }
    if (numReducedCores > 0) {
    output += `

    **Insulation_2:**

    - Material: ${insulationMaterial} (IEC 60502-1)
    - Thickness2: ${insulationThickness2.toFixed(2)} mm
    - Act_D_Insulation2: ${ACT_diameterAfterInsulation2.toFixed(2)} mm         Fict_D_Insulation2: ${Fict_diameterAfterInsulation2.toFixed(2)} mm
    `;}
    if (numCores > 1) {
        output += `
    **Core Assembly:*********************************************************

    - Number of Cores: ${numCores}
    - Fictitious Diameter: ${fictitiousCoreDiameter.toFixed(2)} mm
        `;
    }

    if (innerCoveringThickness > 0) {
        output += `
    **Inner Covering (Bedding:*********************************************************

    - Thickness: ${innerCoveringThickness.toFixed(2)} mm
    - Diameter After Inner Covering: ${diameterAfterInnerCovering.toFixed(2)} mm
        `;
    }

    if (leadSheathThickness > 0) {
        output += `
    **Lead Sheath:*********************************************************

    - Thickness: ${leadSheathThickness.toFixed(2)} mm
    - Diameter After Lead Sheath: ${diameterAfterLeadSheath.toFixed(2)} mm
        `;
    }

    if (separationSheathThickness > 0) {
        output += `
    **Separation Sheath:*********************************************************

    - Thickness: ${separationSheathThickness.toFixed(2)} mm
    - Diameter After Separation Sheath: ${diameterAfterSeparationSheath.toFixed(2)} mm
        `;
    }

    if (armourThickness > 0) {
        output += `
    **Armour:*********************************************************

    - Type: ${armourType}
    - Wire Diameter: ${armourThickness.toFixed(2)} mm
    - Diameter After Armour: ${diameterAfterArmour.toFixed(2)} mm
        `;
    }

    output += `
    **Outer Sheath:*********************************************************

    - Material: ${outerSheathMaterial} (IEC 60502-1)
    - Thickness: ${outerSheathThickness.toFixed(2)} mm
    - Final Overall Diameter: ${finalDiameter.toFixed(2)} mm
    ========================================
    `;

    document.getElementById("output").textContent = output;
}

//********************************************************************************************************

// Functions for layer thickness calculations
function getInsulationThickness(csa, voltage, material) {
    if (material === "PVC") {
        if (voltage === "0.6/1") {
            if (csa <= 2.5) return 0.8;
            if (csa <= 16) return 1.0;
            if (csa <= 35) return 1.2;
            if (csa <= 70) return 1.4;
            if (csa <= 120) return 1.6;
            if (csa = 150) return 1.8;
            if (csa = 240) return 2.2;
            if (csa = 300) return 2.4;
            if (csa = 400) return 2.6;
            if (csa <= 800) return 2.8;
            return 3;
        } else if (voltage === "1.8/3") {
            if (csa <= 240) return 2.2;
            if (csa = 300) return 2.4;
            if (csa = 400) return 2.6;
            if (csa <= 800) return 2.8;


            return 3; // For bigger sizes
        }
    } else if (material === "XLPE") {
        if (voltage === "0.6/1") {
            if (csa <= 16) return 0.7;
            if (csa <= 35) return 0.9;
            if (csa = 50) return 1;
            if (csa <= 95) return 1.1;
            if (csa = 120) return 1.2;
            if (csa = 150) return 1.4;
            if (csa = 185) return 1.6;
            if (csa = 240) return 1.7;
            if (csa = 300) return 1.8;
            if (csa = 400) return 2;
            if (csa = 500) return 2.2;
            if (csa = 630) return 2.4;
            if (csa = 800) return 2.6;
            return 2.8; 
        } else if (voltage === "1.8/3") {
            if (csa <= 400) return 2;
            if (csa = 500) return 2.2;
            if (csa = 630) return 2.4;
            if (csa = 800) return 2.6;
            return 2.8; // For all sizes
        }
    }
    return 0;
}
//***************************************************insulation BOM*********************************************************
function getIntersticeVolume(numWires) {
    if (numWires <= 7) return 1.329;
    if (numWires <= 19) return 2.546;
    if (numWires <= 37) return 4.041;
    if (numWires <= 61) return 5.818;
    if (numWires <= 91) return 7.878;
    if (numWires <= 127) return 10.161;
    return 0; // Default case for higher wire counts
}
function calculateInsulationWeight(material, D, insulationThickness, numWires, Dwire) {
    const densities = {
        PVC: 1.4, // g/cm³
        XLPE: 0.93, // g/cm³
    };

    const density = densities[material.toUpperCase()];
    if (!density) {
        alert(`Unknown insulation material: ${material}`);
        return 0;
    }

    // Outer diameter after insulation
    const D_outer = D + 2 * insulationThickness; // in mm
    const D_inner = D; // in mm
    const intersticeVolume = getIntersticeVolume(numWires);
    // Volume = π * (D_outer² - D_inner²) / 4 * Length (1 km = 1000 meters)
    const volume = ((Math.PI * (Math.pow(D_outer / 10, 2) - Math.pow(D_inner / 10, 2))*100/ 4)+intersticeVolume*Math.pow(Dwire / 10,2)*100)*0.93; // tube is assumed in extrusion mode

    // Weight = Volume * Density (convert cm³ to kg)
    return (density * volume); // kg
}

//*****************************************Assembly fictitious***************************************************************

function getFictitiousCoreDiameter(numCores, mainCoreDiameter, numReducedCores = 0, reducedCoreDiameter = 0) {
    const assemblyCoefficients = {
        2: 2.00, 3: 2.16, 4: 2.42, 5: 2.70, 6: 3.00, 7: 3.00, 7.1: 3.35, 8: 3.45, 8.1: 3.66,
        9: 3.80, 9.1: 4.00, 10: 4.00, 10.1: 4.40, 11: 4.00, 12: 4.16, 12.1: 5.00, 13: 4.41,
        14: 4.41, 15: 4.70, 16: 4.70, 17: 5.00, 18: 5.00, 18.1: 7.00, 19: 5.00, 20: 5.33,
        21: 5.33, 22: 5.67, 23: 5.67, 24: 6.00, 25: 6.00, 26: 6.00, 27: 6.15, 28: 6.41,
        29: 6.41, 30: 6.41, 31: 6.70, 32: 6.70, 33: 6.70, 34: 7.00, 35: 7.00, 36: 7.00,
        37: 7.00, 38: 7.33, 39: 7.33, 40: 7.33, 41: 7.67, 42: 7.67, 43: 7.67, 44: 8.00,
        45: 8.00, 46: 8.00, 47: 8.00, 48: 8.15, 52: 8.41, 61: 9.00
    };

    const totalCores = numCores + numReducedCores;

    if (numReducedCores === 0) {
        // Case 1: All cores have the same nominal cross-sectional area
        const k = assemblyCoefficients[numCores] || 1; // Default to 1 if not found
        return k * mainCoreDiameter;
    } else {
        // Case 2: Cables with one or more reduced cores
        const k = assemblyCoefficients[totalCores] || 1; // Default to 1 if not found
        return k * ((numCores * mainCoreDiameter + numReducedCores * reducedCoreDiameter) / totalCores);
    }
}


//*******************************************************************************************************



// Function to calculate fictitious diameter over the inner covering (DB)

function getInnerCoveringThickness(diameter) {
    // Fictitious thickness (tB) based on diameter (Df)
    return diameter <= 40 ? 0.4 : 0.6;
}



//********************************************************************************************************

function getArmourThickness(type, diameter) {
    if (type === "steelWire") {
        if (diameter <= 10) return 0.8;
        if (diameter <= 15) return 1.25;
        if (diameter <= 25) return 1.6;
        if (diameter <= 35) return 2;
        if (diameter <= 60) return 2.5;
        return 3.15;
    } else if (type === "steelTape") {
        if (diameter <= 30) return 0.2;
        if (diameter <= 70) return 0.5;
        return 0.8;
    }
    return 0;
}


//********************************************************************************************************
function getOuterSheathThickness(material, diameter) {
    if (material === "PVC") {
        if (diameter <= 25) return 1.8; // IEC minimum for small cables
        if (diameter <= 35) return 2.0;
        if (diameter <= 50) return 2.2;
        if (diameter <= 120) return 2.4;
        if (diameter <= 150) return 2.6;
        return 2.8; // For larger diameters
    } else if (material === "PE") {
        if (diameter <= 25) return 1.6; // Slightly thinner for PE
        if (diameter <= 35) return 1.8;
        if (diameter <= 50) return 2.0;
        if (diameter <= 120) return 2.2;
        if (diameter <= 150) return 2.4;
        return 2.6; // For larger diameters
    }
    return 0; // No sheath if material is undefined
}





//*********************************************************************************************************************************************************
const conductorDataTable = {
    copper: {
        round: {
            0: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            1.5: { weight: 13.1, wires: 7, wireDiameter: 0.518, conductorDiameter: 1.52, resistance: 12.1 },
            2.5: { weight: 21.46, wires: 7, wireDiameter: 0.664, conductorDiameter: 1.98, resistance: 7.41 },
            4: { weight: 33.68, wires: 7, wireDiameter: 0.831, conductorDiameter: 2.5, resistance: 4.61 },
            6: { weight: 50.98, wires: 7, wireDiameter: 1.022, conductorDiameter: 3.06, resistance: 3.08 },
            10: { weight: 87.22, wires: 7, wireDiameter: 1.34, conductorDiameter: 4.01, resistance: 1.83 },
            16: { weight: 135.19, wires: 7, wireDiameter: 1.67, conductorDiameter: 4.95, resistance: 1.15 },
            25: { weight: 213.52, wires: 7, wireDiameter: 2.09, conductorDiameter: 6.26, resistance: 0.727 },
            35: { weight: 296.74, wires: 7, wireDiameter: 2.47, conductorDiameter: 7.38, resistance: 0.524 },
            50: { weight: 403.94, wires: 19, wireDiameter: 1.75, conductorDiameter: 8.76, resistance: 0.387 },
            70: { weight: 577.89, wires: 19, wireDiameter: 2.08, conductorDiameter: 10.39, resistance: 0.268 },
            95: { weight: 806.01, wires: 19, wireDiameter: 2.47, conductorDiameter: 12.32, resistance: 0.193 },
            120: { weight: 1015.53, wires: 37, wireDiameter: 1.99, conductorDiameter: 13.87, resistance: 0.153 },
            150: { weight: 1254.13, wires: 37, wireDiameter: 2.19, conductorDiameter: 15.22, resistance: 0.124 },
            185: { weight: 1571.92, wires: 37, wireDiameter: 2.46, conductorDiameter: 17.21, resistance: 0.0991 },
            240: { weight: 2074.17, wires: 61, wireDiameter: 2.2, conductorDiameter: 19.65, resistance: 0.0754 },
            300: { weight: 2598.48, wires: 61, wireDiameter: 2.45, conductorDiameter: 21.97, resistance: 0.0601 },
            400: { weight: 3358.38, wires: 61, wireDiameter: 2.8, conductorDiameter: 24.75, resistance: 0.047 },
            500: { weight: 4302.73, wires: 61, wireDiameter: 3.16, conductorDiameter: 28.33, resistance: 0.0366 },
            630: { weight: 5690, wires: 91, wireDiameter: 2.98, conductorDiameter: 32.78, resistance: 0.0287 },
        },
        RMC: {
            1.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            2.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            4: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            6: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 138, wires: 7, wireDiameter: 1.78, conductorDiameter: 4.7, resistance: 1.15 },
            25: { weight: 217, wires: 7, wireDiameter: 2.22, conductorDiameter: 5.96, resistance: 0.727 },
            35: { weight: 300.75, wires: 7, wireDiameter: 2.59, conductorDiameter: 6.96, resistance: 0.524 },
            50: { weight: 401, wires: 19, wireDiameter: 1.81, conductorDiameter: 8.18, resistance: 0.387 },
            70: { weight: 588.47, wires: 19, wireDiameter: 2.2, conductorDiameter: 9.71, resistance: 0.268 },
            95: { weight: 811.6, wires: 19, wireDiameter: 2.59, conductorDiameter: 11.42, resistance: 0.193 },
            120: { weight: 1028.57, wires: 37, wireDiameter: 2.09, conductorDiameter: 12.9, resistance: 0.153 },
            150: { weight: 1263.83, wires: 37, wireDiameter: 2.31, conductorDiameter: 14.27, resistance: 0.124 },
            185: { weight: 1577.94, wires: 37, wireDiameter: 2.62, conductorDiameter: 15.9, resistance: 0.0991 },
            240: { weight: 2071.17, wires: 61, wireDiameter: 2.31, conductorDiameter: 18.1, resistance: 0.0754 },
            300: { weight: 2611.01, wires: 61, wireDiameter: 2.62, conductorDiameter: 20.28, resistance: 0.0601 },
            400: { weight: 3342.71, wires: 61, wireDiameter: 2.91, conductorDiameter: 23.24, resistance: 0.047 },
            500: { weight: 4319.27, wires: 61, wireDiameter: 3.31, conductorDiameter: 26.41, resistance: 0.0366 },
            630: { weight: 5503.17, wires: 61, wireDiameter: 3.7, conductorDiameter: 29.94, resistance: 0.0283 },
        },
        sector90: {
            1.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            2.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            4: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            6: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 218.5, wires: 7, wireDiameter: 2.22, conductorDiameter: 6.6, resistance: 0.727 },
            35: { weight: 299.75, wires: 7, wireDiameter: 2.59, conductorDiameter: 6.93, resistance: 0.524 },
            50: { weight: 405.44, wires: 7, wireDiameter: 3.02, conductorDiameter: 8.18, resistance: 0.387 },
            70: { weight: 586.92, wires: 19, wireDiameter: 2.19, conductorDiameter: 9.7, resistance: 0.268 },
            95: { weight: 820.82, wires: 19, wireDiameter: 2.59, conductorDiameter: 11.4, resistance: 0.193 },
            120: { weight: 1028.85, wires: 37, wireDiameter: 2.08, conductorDiameter: 12.86, resistance: 0.153 },
            150: { weight: 1270.39, wires: 37, wireDiameter: 2.3, conductorDiameter: 14.25, resistance: 0.124 },
            185: { weight: 1585.93, wires: 37, wireDiameter: 2.59, conductorDiameter: 15.91, resistance: 0.0991 },
            240: { weight: 2090.08, wires: 61, wireDiameter: 2.3, conductorDiameter: 18.4, resistance: 0.0754 },
            300: { weight: 2613.88, wires: 61, wireDiameter: 2.59, conductorDiameter: 20.68, resistance: 0.0601 },
            400: { weight: 3388.45, wires: 61, wireDiameter: 2.93, conductorDiameter: 23.24, resistance: 0.047 },
            500: { weight: 4355.86, wires: 61, wireDiameter: 3.33, conductorDiameter: 26.35, resistance: 0.0366 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        sector120: {
            1.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            2.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            4: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            6: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            35: { weight: 305, wires: 7, wireDiameter: 2.59, conductorDiameter: 6.93, resistance: 0.524 },
            50: { weight: 412, wires: 7, wireDiameter: 3.02, conductorDiameter: 8.18, resistance: 0.387 },
            70: { weight: 595, wires: 19, wireDiameter: 2.19, conductorDiameter: 9.7, resistance: 0.268 },
            95: { weight: 825.5, wires: 19, wireDiameter: 2.59, conductorDiameter: 11.4, resistance: 0.193 },
            120: { weight: 1040.0, wires: 37, wireDiameter: 2.08, conductorDiameter: 12.86, resistance: 0.153 },
            150: { weight: 1290.0, wires: 37, wireDiameter: 2.3, conductorDiameter: 14.25, resistance: 0.124 },
            185: { weight: 1606.5, wires: 37, wireDiameter: 2.59, conductorDiameter: 15.91, resistance: 0.0991 },
            240: { weight: 2120.0, wires: 61, wireDiameter: 2.3, conductorDiameter: 18.4, resistance: 0.0754 },
            300: { weight: 2660.0, wires: 61, wireDiameter: 2.59, conductorDiameter: 20.68, resistance: 0.0601 },
            400: { weight: 3445.0, wires: 61, wireDiameter: 2.93, conductorDiameter: 23.24, resistance: 0.047 },
            500: { weight: 4352.0, wires: 61, wireDiameter: 3.33, conductorDiameter: 26.35, resistance: 0.0366 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        sector180: {
            1.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            2.5: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            4: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            6: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            35: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            50: { weight: 412, wires: 19, wireDiameter: 1.85, conductorDiameter: 8.18, resistance: 0.387 },
            70: { weight: 595, wires: 19, wireDiameter: 2.24, conductorDiameter: 9.7, resistance: 0.268 },
            95: { weight: 825.5, wires: 19, wireDiameter: 2.62, conductorDiameter: 11.4, resistance: 0.193 },
            120: { weight: 1040.0, wires: 37, wireDiameter: 2.1, conductorDiameter: 12.86, resistance: 0.153 },
            150: { weight: 1290.0, wires: 37, wireDiameter: 2.33, conductorDiameter: 14.25, resistance: 0.124 },
            185: { weight: 1606.5, wires: 37, wireDiameter: 2.62, conductorDiameter: 15.91, resistance: 0.0991 },
            240: { weight: 2120.0, wires: 61, wireDiameter: 2.33, conductorDiameter: 18.4, resistance: 0.0754 },
            300: { weight: 2660.0, wires: 61, wireDiameter: 2.62, conductorDiameter: 20.68, resistance: 0.0601 },
            400: { weight: 3445.0, wires: 61, wireDiameter: 2.95, conductorDiameter: 23.24, resistance: 0.047 },
            500: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        flex: {
            1.5: { weight: 12.13, wires: 27, wireDiameter: 0.244, conductorDiameter: 1.54, resistance: 13.3 },
            2.5: { weight: 19.65, wires: 46, wireDiameter: 0.244, conductorDiameter: 1.97, resistance: 7.98 },
            4: { weight: 31.44, wires: 48, wireDiameter: 0.300, conductorDiameter: 2.47, resistance: 4.95 },
            6: { weight: 46.9, wires: 75, wireDiameter: 0.295, conductorDiameter: 3.02, resistance: 3.3 },
            10: { weight: 81.1, wires: 75, wireDiameter: 0.391, conductorDiameter: 3.99, resistance: 1.91 },
            16: { weight: 129.6, wires: 116, wireDiameter: 0.395, conductorDiameter: 5.2, resistance: 1.21 },
            25: { weight: 206.52, wires: 175, wireDiameter: 0.405, conductorDiameter: 6.2, resistance: 0.78 },
            35: { weight: 290.73, wires: 259, wireDiameter: 0.395, conductorDiameter: 7.6, resistance: 0.554 },
            50: { weight: 427.07, wires: 364, wireDiameter: 0.400, conductorDiameter: 9.2, resistance: 0.386 },
            70: { weight: 615.54, wires: 350, wireDiameter: 0.486, conductorDiameter: 11.2, resistance: 0.272 },
            95: { weight: 795, wires: 448, wireDiameter: 0.491, conductorDiameter: 12.7, resistance: 0.206 },
            120: { weight: 1011.00, wires: 574, wireDiameter: 0.491, conductorDiameter: 14.5, resistance: 0.161 },
            150: { weight: 1266.00, wires: 714, wireDiameter: 0.491, conductorDiameter: 16.1, resistance: 0.129 },
            185: { weight: 1565.00, wires: 882, wireDiameter: 0.491, conductorDiameter: 17.8, resistance: 0.106 },
            240: { weight: 2005.00, wires: 1134, wireDiameter: 0.496, conductorDiameter: 20.3, resistance: 0.0801 },
            300: { weight: 2532.32, wires: 1414, wireDiameter: 0.496, conductorDiameter: 22.6, resistance: 0.0641 },
            400: { weight: 3398.48, wires: 1834, wireDiameter: 0.496, conductorDiameter: 25.8, resistance: 0.0486 },
            500: { weight: 4230.55, wires: 2380, wireDiameter: 0.496, conductorDiameter: 29.5, resistance: 0.0384 },
            630: { weight: 5506.00, wires: 2257, wireDiameter: 0.587, conductorDiameter: 37.4, resistance: 0.0287 },
        },


    },
    aluminum: {
        round: {
            10: { weight: 28.8, wires: 7, wireDiameter: 1.39, conductorDiameter: 4.18, resistance: 3.08 },
            16: { weight: 44.0, wires: 7, wireDiameter: 1.7, conductorDiameter: 5.1, resistance: 1.91 },
            25: { weight: 67.0, wires: 7, wireDiameter: 2.1, conductorDiameter: 6.3, resistance: 1.2 },
            35: { weight: 92.0, wires: 7, wireDiameter: 2.47, conductorDiameter: 7.41, resistance: 0.868 },
            50: { weight: 138.0, wires: 19, wireDiameter: 1.8, conductorDiameter: 9.0, resistance: 0.641 },
            70: { weight: 182.0, wires: 19, wireDiameter: 2.1, conductorDiameter: 10.5, resistance: 0.443 },
            95: { weight: 252.0, wires: 19, wireDiameter: 2.5, conductorDiameter: 12.5, resistance: 0.32 },
            120: { weight: 321.0, wires: 37, wireDiameter: 2.0, conductorDiameter: 14.0, resistance: 0.253 },
            150: { weight: 405.7, wires: 37, wireDiameter: 2.25, conductorDiameter: 15.8, resistance: 0.206 },
            185: { weight: 500.0, wires: 37, wireDiameter: 2.5, conductorDiameter: 17.5, resistance: 0.164 },
            240: { weight: 661.0, wires: 37, wireDiameter: 2.9, conductorDiameter: 20.3, resistance: 0.125 },
            300: { weight: 0.0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            400: { weight: 0.0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            500: { weight: 0.0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            630: { weight: 0.0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            800: { weight: 0.0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            1000: { weight: 0.0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        RMC: {
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 67, wires: 7, wireDiameter: 2.24, conductorDiameter: 6.2, resistance: 1.2 },
            35: { weight: 92, wires: 7, wireDiameter: 2.51, conductorDiameter: 7.1, resistance: 0.868 },
            50: { weight: 124, wires: 7, wireDiameter: 2.88, conductorDiameter: 8.3, resistance: 0.641 },
            70: { weight: 179, wires: 19, wireDiameter: 2.18, conductorDiameter: 9.7, resistance: 0.443 },
            95: { weight: 254, wires: 19, wireDiameter: 2.54, conductorDiameter: 11.55, resistance: 0.32 },
            120: { weight: 315, wires: 19, wireDiameter: 2.85, conductorDiameter: 12.95, resistance: 0.253 },
            150: { weight: 380, wires: 19, wireDiameter: 3.19, conductorDiameter: 14.3, resistance: 0.206 },
            185: { weight: 480, wires: 37, wireDiameter: 2.57, conductorDiameter: 15.9, resistance: 0.164 },
            240: { weight: 635, wires: 37, wireDiameter: 2.91, conductorDiameter: 18.4, resistance: 0.125 },
            300: { weight: 792, wires: 37, wireDiameter: 3.25, conductorDiameter: 20.5, resistance: 0.1 },
            400: { weight: 1028, wires: 61, wireDiameter: 2.91, conductorDiameter: 23.24, resistance: 0.0778 },
            500: { weight: 1308, wires: 61, wireDiameter: 3.25, conductorDiameter: 26.35, resistance: 0.0605 },
            630: { weight: 1700, wires: 61, wireDiameter: 3.71, conductorDiameter: 30.4, resistance: 0.0469 },
            800: { weight: 2175.43, wires: 61, wireDiameter: 4.24, conductorDiameter: 34.15, resistance: 0.0367 },
            1000: { weight: 2695.0, wires: 61, wireDiameter: 4.62, conductorDiameter: 38.4, resistance: 0.0291 },
        },
        sector90: {
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 67, wires: 7, wireDiameter: 2.18, conductorDiameter: 6.54, resistance: 1.2 },
            35: { weight: 94, wires: 7, wireDiameter: 2.56, conductorDiameter: 6.93, resistance: 0.868 },
            50: { weight: 124, wires: 7, wireDiameter: 2.98, conductorDiameter: 8.86, resistance: 0.641 },
            70: { weight: 179, wires: 19, wireDiameter: 2.18, conductorDiameter: 9.7, resistance: 0.443 },
            95: { weight: 254, wires: 19, wireDiameter: 2.56, conductorDiameter: 12.5, resistance: 0.32 },
            120: { weight: 315, wires: 19, wireDiameter: 2.88, conductorDiameter: 14, resistance: 0.253 },
            150: { weight: 380, wires: 37, wireDiameter: 2.29, conductorDiameter: 14.25, resistance: 0.206 },
            185: { weight: 480, wires: 37, wireDiameter: 2.57, conductorDiameter: 15.91, resistance: 0.164 },
            240: { weight: 635, wires: 37, wireDiameter: 2.97, conductorDiameter: 18.4, resistance: 0.125 },
            300: { weight: 790, wires: 37, wireDiameter: 3.25, conductorDiameter: 20.68, resistance: 0.1 },
            400: { weight: 1019, wires: 61, wireDiameter: 2.92, conductorDiameter: 23.24, resistance: 0.0778 },
            500: { weight: 1315, wires: 61, wireDiameter: 3.25, conductorDiameter: 26.3, resistance: 0.0605 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            800: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            1000: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        sector120: {
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            35: { weight: 94, wires: 7, wireDiameter: 2.56, conductorDiameter: 6.93, resistance: 0.868 },
            50: { weight: 124, wires: 7, wireDiameter: 2.98, conductorDiameter: 8.18, resistance: 0.641 },
            70: { weight: 179, wires: 19, wireDiameter: 2.18, conductorDiameter: 9.7, resistance: 0.443 },
            95: { weight: 254, wires: 19, wireDiameter: 2.56, conductorDiameter: 12.5, resistance: 0.32 },
            120: { weight: 315, wires: 19, wireDiameter: 2.88, conductorDiameter: 14, resistance: 0.253 },
            150: { weight: 380, wires: 37, wireDiameter: 2.29, conductorDiameter: 15.4, resistance: 0.206 },
            185: { weight: 480, wires: 37, wireDiameter: 2.57, conductorDiameter: 15.91, resistance: 0.164 },
            240: { weight: 635, wires: 37, wireDiameter: 2.97, conductorDiameter: 18.4, resistance: 0.125 },
            300: { weight: 790, wires: 37, wireDiameter: 3.25, conductorDiameter: 20.68, resistance: 0.1 },
            400: { weight: 1019, wires: 61, wireDiameter: 2.93, conductorDiameter: 23.24, resistance: 0.0778 },
            500: { weight: 1315, wires: 61, wireDiameter: 3.33, conductorDiameter: 26.35, resistance: 0.0605 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            800: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            1000: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        sector180: {
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            35: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            50: { weight: 138, wires: 7, wireDiameter: 2.98, conductorDiameter: 8.86, resistance: 0.641 },
            70: { weight: 182, wires: 19, wireDiameter: 2.18, conductorDiameter: 9.7, resistance: 0.443 },
            95: { weight: 251.5, wires: 19, wireDiameter: 2.56, conductorDiameter: 12.5, resistance: 0.32 },
            120: { weight: 312, wires: 19, wireDiameter: 2.88, conductorDiameter: 14, resistance: 0.253 },
            150: { weight: 388, wires: 37, wireDiameter: 2.29, conductorDiameter: 15.4, resistance: 0.206 },
            185: { weight: 485, wires: 37, wireDiameter: 2.57, conductorDiameter: 15.91, resistance: 0.164 },
            240: { weight: 632, wires: 37, wireDiameter: 2.97, conductorDiameter: 18.4, resistance: 0.125 },
            300: { weight: 795, wires: 37, wireDiameter: 3.27, conductorDiameter: 20.68, resistance: 0.1 },
            400: { weight: 1019, wires: 61, wireDiameter: 2.92, conductorDiameter: 23.24, resistance: 0.0778 },
            500: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            800: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            1000: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        },
        flex: {
            10: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            16: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            25: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            35: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            50: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            70: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            95: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            120: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            150: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            185: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            240: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            300: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            400: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            500: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            630: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            800: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
            1000: { weight: 0, wires: 0, wireDiameter: 0, conductorDiameter: 0, resistance: 0 },
        }
    },
};


function calculateConductorWeight(material, shape, csa) {
    const normalizedMaterial = material.toLowerCase(); // Normalize to lowercase


    const data = conductorDataTable[normalizedMaterial][shape][csa];

    if (!data || data.weight === 0) {
        alert(`Data not found or weight unavailable for CSA: ${csa} mm², shape: ${shape}, and material: ${material}`);
    }
    return data;// Weight in kg/km
}
//*****************************************************************MICA****************************************************************************************
// Table for mica tape width based on conductor cross-section
const micaTapeWidthTable = {
    1.5: 6, 2.5: 6, 4: 8, 6: 10, 10: 10, 16: 15, 25: 20, 35: 20,
    50: 20, 70: 30, 95: 30, 120: 30, 150: 30, 185: 30, 240: 40,
    300: 40, 400: 40, 500: 40, 630: 40, 800: 40, 1000: 40
};

function calculateMicaLayer(conductorDiameter, csa, micaApplied) {
    if (micaApplied === "yes") {
        const micaThickness = 0.13; // Standard thickness for two mica tapes
        const micaWidth = micaTapeWidthTable[csa] || 0; // Fetch width based on CSA
        const updatedDiameter = conductorDiameter + 8 * micaThickness; // Increase diameter

        return {
            micaApplied: true,
            micaThickness,
            micaWidth,
            updatedDiameter
        };
    }

    // Return default values if mica tape is not applied
    return {
        micaApplied: false,
        micaThickness: 0,
        micaWidth: 0,
        updatedDiameter: conductorDiameter
    };
}



//*********************************************************************************************************************************************************
function populateBOMTable(bomData) {
    const bomTable = document.getElementById("bomTable").querySelector("tbody");

    // Clear previous BOM entries
    bomTable.innerHTML = "";

    // Add each layer's data to the table
    bomData.forEach((item) => {
        const row = `
            <tr>
                <td>${item.layer}</td>
                <td>${item.material}</td>
                <td>${item.weight.toFixed(2)}</td>
            </tr>
        `;
        bomTable.insertAdjacentHTML("beforeend", row);
    });
}

//*********************************************************************************************************************************************************
//exporting............................................................................

document.getElementById("export").addEventListener("click", exportOutput);

function exportOutput() {
    const output = document.getElementById("output").textContent;

    if (!output.trim()) {
        alert("No output available to export.");
        return;
    }

    const blob = new Blob([output], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "Cable_Calculator_Output.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url); // Clean up the URL
}


//*********************************************************************************************************************************************************
// Function to export BOM to Excel
function exportBOMToExcel() {
    const bomTable = document.getElementById("bomTable");
    const tableRows = bomTable.querySelectorAll("tbody tr");

    // Prepare data for Excel
    const excelData = [["Layer", "Material", "Weight (kg/km)"]]; // Header row

    tableRows.forEach((row) => {
        const cells = row.querySelectorAll("td");
        const rowData = Array.from(cells).map((cell) => cell.textContent.trim());
        excelData.push(rowData);
    });

    // Convert data to a worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);

    // Create a workbook and append the worksheet
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "BOM");

    // Export the workbook as an Excel file
    XLSX.writeFile(workbook, "Cable_BOM.xlsx");
}

// Attach event listener to the export button
document.getElementById("exportExcel").addEventListener("click", exportBOMToExcel);