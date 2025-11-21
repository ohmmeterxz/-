/**
 * @file Code.gs
 * Server-side logic for the Loeng Nok Tha School Registration Web App.
 * Handles sheet creation, data retrieval, form submission, and admin/teacher logic.
 */

// --- GLOBAL CONFIGURATION ---
const APP_TITLE = "รายงานมอบตัวนักเรียน ชั้นมัธยมศึกษาปีที่ 1 โรงเรียนเลิงนกทา";
const LOGO_URL = "https://img2.pic.in.th/pic/8035d5bf692a96df6557ecd3267bcb50.png"; // Placeholder. Will fix.
// Note: The Google Drive link needs to be a direct image link. 
// For now, using a placeholder. You might need to re-upload the logo to a host like Imgur
// or change sharing settings to get a direct link.
// Let's try to convert the provided Google Drive link
const GOOGLE_DRIVE_LOGO_ID = "1jZ6e1bdmlNeyFVq-Jx2LLX_Inv-AaFYg";
const DIRECT_LOGO_URL = `https://img2.pic.in.th/pic/8035d5bf692a96df6557ecd3267bcb50.png`;

// +++ NEW: Hardcoded Root Admin +++
// ผู้ดูแลระบบหลัก (admin) จะถูกเก็บไว้ที่นี่แทนการเก็บในชีต
const ROOT_ADMIN_USER = "admin";
const ROOT_ADMIN_PASS = "adminx";
// +++ END NEW +++


const TEMPLATE_DOC_ID = "15GdwKtkORJhiiA4hdpvMftwjnRymq3XUNSA_68USSJY";
const IMAGE_FOLDER_NAME = "รูปภาพรายงานมอบตัวนักเรียน";
const REPORT_FOLDER_NAME = "รายงานมอบตัวนักเรียน (พิมพ์)";

// Sheet Names
const WAITING_SHEET_NAME = "รายชื่อนักเรียนรอมอบตัว";
const REGISTERED_SHEET_NAME = "รายชื่อนักเรียนที่มอบตัวแล้ว";
const ADMIN_SHEET_NAME = "รายชื่อผู้ดูแลระบบ";
const STATS_SHEET_NAME = "สถิติการเข้าชม";
const WELCOME_CARD_SHEET_NAME = "หน้าการ์ดต้อนรับ"; // +++ NEW +++

// Headers
const WAITING_HEADERS = ["เลขบัตรประจำตัวประชาชน", "คำนำหน้า", "ชื่อ", "นามสกุล", "ห้องที่"];
const ADMIN_HEADERS = ["Username", "Password", "Role", "ClassAccess"]; // Role: "admin" or "teacher"
const STATS_HEADERS = ["Timestamp", "VisitCount"];
const WELCOME_CARD_HEADERS = ["Title", "Message", "IconName", "IsActive"]; // +++ NEW +++

// All 9 sections + student info + system info = ~90 columns
// [SYSTEM, STUDENT_INFO, SECTION_1, ..., SECTION_9]
const REGISTERED_HEADERS = [
  // System Info
  "Timestamp", "RegisteredByCitizenId", "StudentPhotoUrl",
  // Student Info (from waiting list)
  "citizenId", "prefixTh", "firstNameTh", "lastNameTh", "room",
  // Section 1: ข้อมูลนักเรียน
  "prefixEn", "firstNameEn", "lastNameEn", "nicknameTh", // <<< Added "nicknameTh"
  "dob", "birthHospital", "birthProvince",
  "bloodType", "ethnicity", "nationality", "religion", "weight", "height",
  "healthDisease", "disabilityType", "disabilityDetail", "specialTalent",
  "graduatedFrom", "graduatedGpa", "schoolName", "schoolProvince", // <<< Removed "graduatedClass"
  // Section 2: ที่อยู่ตามทะเบียนบ้าน
  "houseAddressHomeId", "houseAddressNumber", "houseAddressMoo", "houseAddressStreet", "houseAddressSubDistrict", "houseAddressDistrict", "houseAddressProvince", "houseAddressZip", "houseAddressPhone",
  // Section 3: ที่อยู่ปัจจุบัน
  "currentAddressType", "currentAddressHomeId", "currentAddressNumber", "currentAddressMoo", "currentAddressStreet", "currentAddressSubDistrict", "currentAddressDistrict", "currentAddressProvince", "currentAddressZip", "currentAddressPhone",
  // Section 4: การเดินทาง
  "commuteMethod", "commuteDistance", "commuteTime", // <<< ย้าย "commuteDistance" มาไว้ตรงนี้
  // Section 5: สถานภาพบิดามารดา
  "parentStatus", "parentStatusOther",
  // Section 6: จำนวนพี่น้อง
  "siblingOrder", "siblingOlderBro", "siblingYoungerBro", "siblingOlderSis", "siblingYoungerSis", "siblingInSchool", "siblingInSchoolClass",
  // Section 7: ข้อมูลบิดา-มารดา
  "fatherPrefix", "fatherFirstName", "fatherLastName", "fatherOccupation", "fatherWorkplace", "fatherIncome", "fatherPhone",
  "motherPrefix", "motherFirstName", "motherLastName", "motherOccupation", "motherWorkplace", "motherIncome", "motherPhone",
  // Section 8: ข้อมูลผู้ปกครอง
  "guardianType", "guardianOtherPrefix", "guardianOtherFirstName", "guardianOtherLastName", "guardianOtherRelation",
  "guardianOtherOccupation", "guardianOtherIncome", "guardianOtherPhone",
  // Section 9: เอกสารหลักฐาน
  "docList", "docOther", "consent"
  // +++ NEW FIELD (Added at the end) +++ // <<< ลบ "commuteDistance" ออกจากท้ายอาร์เรย์นี้
];


// +++ NEW: Thai Headers for Sheet Display +++
// This array maps 1:1 to REGISTERED_HEADERS
const REGISTERED_HEADERS_THAI = [
  // System Info
  "Timestamp", "RegisteredByCitizenId", "StudentPhotoUrl",
  // Student Info (from waiting list)
  "เลขบัตรประจำตัวประชาชน", "คำนำหน้า (ไทย)", "ชื่อ (ไทย)", "นามสกุล (ไทย)", "ห้อง",
  // Section 1: ข้อมูลนักเรียน
  "คำนำหน้า (Eng)", "ชื่อ (Eng)", "นามสกุล (Eng)", "ชื่อเล่น (ไทย)",
  "วัน/เดือน/ปีเกิด", "โรงพยาบาลที่เกิด", "จังหวัดที่เกิด",
  "กลุ่มเลือด", "เชื้อชาติ", "สัญชาติ", "ศาสนา", "น้ำหนัก (kg)", "ส่วนสูง (cm)",
  "โรคประจำตัว (ถ้ามี)", "ความพิการ", "ระบุความพิการ (ถ้ามี)", "ความสามารถพิเศษ",
  "ชั้นที่จบ", "ผลการเรียนเฉลี่ยสะสม (GPA)", "ชื่อสถานศึกษาเดิม", "จังหวัด (สถานศึกษาเดิม)",
  // Section 2: ที่อยู่ตามทะเบียนบ้าน
  "รหัสประจำบ้าน (ทะเบียนบ้าน)", "บ้านเลขที่ (ทะเบียนบ้าน)", "หมู่ที่ (ทะเบียนบ้าน)", "ถนน (ทะเบียนบ้าน)", "ตำบล (ทะเบียนบ้าน)", "อำเภอ (ทะเบียนบ้าน)", "จังหวัด (ทะเบียนบ้าน)", "รหัสไปรษณีย์ (ทะเบียนบ้าน)", "โทรศัพท์ (ทะเบียนบ้าน)",
  // Section 3: ที่อยู่ปัจจุบัน
  "ประเภทที่อยู่ปัจจุบัน", "รหัสประจำบ้าน (ปัจจุบัน)", "บ้านเลขที่ (ปัจจุบัน)", "หมู่ที่ (ปัจจุบัน)", "ถนน (ปัจจุบัน)", "ตำบล (ปัจจุบัน)", "อำเภอ (ปัจจุบัน)", "จังหวัด (ปัจจุบัน)", "รหัสไปรษณีย์ (ปัจจุบัน)", "โทรศัพท์ (ปัจจุบัน)",
  // Section 4: การเดินทาง
  "วิธีการเดินทาง", "ระยะทาง (ก.ม.)", "เวลาเดินทาง (นาที)", // <<< ย้าย "ระยะทาง (ก.ม.)" มาไว้ตรงนี้
  // Section 5: สถานภาพบิดามารดา
  "สถานภาพสมรส บิดา - มารดา", "สถานภาพสมรส (อื่นๆ)",
  // Section 6: จำนวนพี่น้อง
  "เป็นบุตรลำดับที่", "จำนวนพี่ชาย (คน)", "จำนวนน้องชาย (คน)", "จำนวนพี่สาว (คน)", "จำนวนน้องสาว (คน)", "พี่-น้อง ที่เรียนที่เลิงนกทา (คน)", "ระดับชั้น (พี่-น้อง)",
  // Section 7: ข้อมูลบิดา-มารดา
  "คำนำหน้า (บิดา)", "ชื่อ (บิดา)", "สกุล (บิดา)", "อาชีพ (บิดา)", "สถานที่ทำงาน (บิดา)", "รายได้/เดือน (บิดา)", "โทรศัพท์ (บิดา)",
  "คำนำหน้า (มารดา)", "ชื่อ (มารดา)", "สกุล (มารดา)", "อาชีพ (มารดา)", "สถานที่ทำงาน (มารดา)", "รายได้/เดือน (มารดา)", "โทรศัพท์ (มารดา)",
  // Section 8: ข้อมูลผู้ปกครอง
  "ผู้ปกครอง", "คำนำหน้า (ผู้ปกครองอื่น)", "ชื่อ (ผู้ปกครองอื่น)", "สกุล (ผู้ปกครองอื่น)", "เกี่ยวข้องเป็น (ผู้ปกครองอื่น)",
  "อาชีพ (ผู้ปกครองอื่น)", "รายได้/เดือน (ผู้ปกครองอื่น)", "โทรศัพท์ (ผู้ปกครองอื่น)",
  // Section 9: เอกสารหลักฐาน
  "รายการเอกสาร", "เอกสาร (อื่นๆ)", "ความยินยอม"
  // +++ NEW FIELD (Added at the end) +++ // <<< ลบ "ระยะทาง (ก.ม.)" ออกจากท้ายอาร์เรย์นี้
];
// +++ END NEW +++


// +++ NEW: Placeholder mapping for printing +++
// This map links the "Header Name" (from REGISTERED_HEADERS)
// to the "Short Placeholder" (used in the Google Doc template).
// This allows the template to use short names (e.g., {fTh})
// without breaking the rest of the application.
//
// *** สำคัญ: คุณต้องอัปเดต Google Doc Template ของคุณให้ใช้ Placeholder ตัวย่อเหล่านี้ ***
//
const PRINT_PLACEHOLDERS = {
  // System Info
  "Timestamp": "ts",
  "RegisteredByCitizenId": "regCid",
  "StudentPhotoUrl": "pUrl",
  // Student Info
  "citizenId": "cid",
  "prefixTh": "pTh",
  "firstNameTh": "fTh",
  "lastNameTh": "lTh",
  "room": "room",
  // Section 1
  "prefixEn": "pEn",
  "firstNameEn": "fEn",
  "lastNameEn": "lEn",
  "nicknameTh": "nTh",
  "dob": "dob",
  "birthHospital": "bHos",
  "birthProvince": "bPrv",
  "bloodType": "bTyp",
  "ethnicity": "ethn",
  "nationality": "natn",
  "religion": "relg",
  "weight": "w",
  "height": "h",
  "healthDisease": "ill",
  "disabilityType": "disT",
  "disabilityDetail": "disD",
  "specialTalent": "tln",
  "graduatedFrom": "gFrm",
  "graduatedGpa": "gpa",
  "schoolName": "sNam",
  "schoolProvince": "sPrv",
  // Section 2
  "houseAddressHomeId": "hHid",
  "houseAddressNumber": "hNum",
  "houseAddressMoo": "hMoo",
  "houseAddressStreet": "hStr",
  "houseAddressSubDistrict": "hSub",
  "houseAddressDistrict": "hDis",
  "houseAddressProvince": "hPrv",
  "houseAddressZip": "hZip",
  "houseAddressPhone": "hPhn",
  // Section 3
  "currentAddressType": "cTyp",
  "currentAddressHomeId": "cHid",
  "currentAddressNumber": "cNum",
  "currentAddressMoo": "cMoo",
  "currentAddressStreet": "cStr",
  "currentAddressSubDistrict": "cSub",
  "currentAddressDistrict": "cDis",
  "currentAddressProvince": "cPrv",
  "currentAddressZip": "cZip",
  "currentAddressPhone": "cPhn",
  // Section 4
  "commuteMethod": "cMut",
  // <<< REMOVED: "commuteDistance": "cDisKm", (บรรทัดนี้ถูกลบออก)
  "commuteTime": "cTim",
  // Section 5
  "parentStatus": "pSts",
  "parentStatusOther": "pStsO",
  // Section 6
  "siblingOrder": "sOrd",
  "siblingOlderBro": "sOB",
  "siblingYoungerBro": "sYB",
  "siblingOlderSis": "sOS",
  "siblingYoungerSis": "sYS",
  "siblingInSchool": "sSch",
  "siblingInSchoolClass": "sCls",
  // Section 7
  "fatherPrefix": "fPre",
  "fatherFirstName": "fFN",
  "fatherLastName": "fLN",
  "fatherOccupation": "fOcc",
  "fatherWorkplace": "fWrk",
  "fatherIncome": "fInc",
  "fatherPhone": "fPhn",
  "motherPrefix": "mPre",
  "motherFirstName": "mFN",
  "motherLastName": "mLN",
  "motherOccupation": "mOcc",
  "motherWorkplace": "mWrk",
  "motherIncome": "mInc",
  "motherPhone": "mPhn",
  // Section 8
  "guardianType": "gTyp",
  "guardianOtherPrefix": "gOPre",
  "guardianOtherFirstName": "gOFN",
  "guardianOtherLastName": "gOLN",
  "guardianOtherRelation": "gORel",
  "guardianOtherOccupation": "gOOcc",
  "guardianOtherIncome": "gOInc",
  "guardianOtherPhone": "gOPhn",
  // Section 9
  "docList": "docs",
  "docOther": "docO",
  "consent": "csnt"
  // +++ NEW FIELD (Added at the end) +++ // <<< ลบ "commuteDistance" ออกจากท้ายอ็อบเจกต์นี้
};
// +++ END NEW +++


// --- WEB APP ENTRY POINTS ---

/**
 * Main function to serve the HTML web app.
 * @returns {HtmlOutput} The HTML service output.
 */
function doGet() {
  const html = HtmlService.createTemplateFromFile("index").evaluate();
  html.setTitle(APP_TITLE);
  html.addMetaTag("viewport", "width=device-width, initial-scale=1.0");
  return html;
}

/**
 * Include function to allow index.html to load other files (like CSS or JS)
 * @param {string} filename - The name of the file to include.
 * @returns {string} The content of the file.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Gets the web app's URL.
 * @returns {string} The URL of the deployed web app.
 */
function getWebAppUrl() {
  return ScriptApp.getService().getUrl();
}

// --- INITIALIZATION ---

/**
 * Initializes the spreadsheet with necessary sheets, headers, and folders.
 * This function should be run manually once at setup.
 */
function initializeApp() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Create Folders
  const imageFolder = getOrCreateFolder(IMAGE_FOLDER_NAME);
  const reportFolder = getOrCreateFolder(REPORT_FOLDER_NAME);
  Logger.log(`Folders ready. Image Folder ID: ${imageFolder.getId()}, Report Folder ID: ${reportFolder.getId()}`);

  // Create Sheets and Headers
  getOrCreateSheet(ss, WAITING_SHEET_NAME, WAITING_HEADERS);
  // +++ MODIFIED: Pass Thai headers for the registered sheet +++
  getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS_THAI); 
  // +++ MODIFIED: Assign return value to adminSheet +++
  const adminSheet = getOrCreateSheet(ss, ADMIN_SHEET_NAME, ADMIN_HEADERS); 
  // --- END MODIFIED ---
  getOrCreateSheet(ss, STATS_SHEET_NAME, STATS_HEADERS);
  const welcomeSheet = getOrCreateSheet(ss, WELCOME_CARD_SHEET_NAME, WELCOME_CARD_HEADERS); // +++ NEW +++

  // Populate default users if admin sheet is new
  if (adminSheet.getLastRow() < 2) { // Only headers exist
    Logger.log("Populating default users...");
    const defaultUsers = [
      // ["admin", "adminx", "admin", "all"], // <<< REMOVED: Root admin is now hardcoded
    ];
    // Create 13 teacher users
    for (let i = 1; i <= 13; i++) {
      defaultUsers.push([`teacher${i}`, `room${i}`, "teacher", `ม.1/${i}`]);
    }
    
    // +++ NEW: Check if there are any users to add +++
    if (defaultUsers.length > 0) {
      adminSheet.getRange(2, 1, defaultUsers.length, defaultUsers[0].length).setValues(defaultUsers);
      Logger.log("Default teacher users created.");
    } else {
      Logger.log("No default users to add (root admin is hardcoded).");
    }
    // +++ END NEW +++
  }

  // +++ NEW: Add default welcome card if new +++
  if (welcomeSheet.getLastRow() < 2) {
    Logger.log("Populating default welcome card...");
    welcomeSheet.appendRow([
      "ยินดีต้อนรับ",
      "เข้าสู่ระบบรายงานมอบตัวนักเรียน <br> โรงเรียนเลิงนกทา",
      "sparkles-outline",
      true
    ]);
  }
  // +++ END NEW +++

  Logger.log("Initialization complete.");
  return "Initialization complete. All sheets, headers, and folders are ready.";
}

/**
 * Gets or creates a folder in Google Drive.
 * @param {string} folderName - The name of the folder.
 * @returns {Folder} The Google Drive Folder object.
 */
function getOrCreateFolder(folderName) {
  const drive = DriveApp;
  const folders = drive.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next(); // Folder exists
  }
  return drive.createFolder(folderName); // Create new folder
}


/**
 * Gets or creates a sheet in the active spreadsheet and sets headers if it's new or empty.
 * @param {Spreadsheet} ss - The active Spreadsheet object.
 * @param {string} sheetName - The name of the sheet.
 * @param {Array<string>} headers - An array of header strings. (These are the values to be set in Row 1)
 * @returns {Sheet} The Google Sheet object.
 */
function getOrCreateSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    Logger.log(`Created new sheet: ${sheetName}`);
  }

  // Check if headers are missing
  if (sheet.getLastRow() === 0) {
    Logger.log(`Sheet "${sheetName}" is empty. Adding headers.`);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
    SpreadsheetApp.flush(); // Ensure changes are saved
  }
  
  return sheet;
}


// --- API FUNCTIONS (Called from Client-side JS) ---

// +++ NEW FUNCTION: getWelcomeCardData +++
/**
 * Fetches the active welcome card data for the homepage.
 * @returns {object} An object with status and data, or not_found.
 */
function getWelcomeCardData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const welcomeSheet = getOrCreateSheet(ss, WELCOME_CARD_SHEET_NAME, WELCOME_CARD_HEADERS);
    if (welcomeSheet.getLastRow() < 2) {
      return { status: "not_found" };
    }
    const data = welcomeSheet.getRange(2, 1, welcomeSheet.getLastRow() - 1, WELCOME_CARD_HEADERS.length).getValues();
    
    const titleIndex = WELCOME_CARD_HEADERS.indexOf("Title");
    const msgIndex = WELCOME_CARD_HEADERS.indexOf("Message");
    const iconIndex = WELCOME_CARD_HEADERS.indexOf("IconName");
    const activeIndex = WELCOME_CARD_HEADERS.indexOf("IsActive");
    
    // +++ NEW: Store multiple active cards +++
    const activeCards = [];
    
    for (const row of data) {
      if (row[activeIndex] === true) {
        // +++ NEW: Add to array +++
        activeCards.push({
          title: row[titleIndex],
          message: row[msgIndex],
          iconName: row[iconIndex]
        });
        // --- REMOVED: Old return
        /*
        return {
          status: "success",
          data: {
            title: row[titleIndex],
            message: row[msgIndex],
            iconName: row[iconIndex]
          }
        };
        */
      }
    }
    
    // +++ NEW: Check array and return +++
    if (activeCards.length > 0) {
      return {
        status: "success",
        data: activeCards // Return array of cards
      };
    }
    
    return { status: "not_found" }; // No active card
  } catch (e) {
    Logger.log(`Error in getWelcomeCardData: ${e}`);
    return { status: "error", message: e.message };
  }
}
// +++ END NEW FUNCTION +++


/**
 * Records a new visit to the site.
 */
function recordVisit() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const statsSheet = getOrCreateSheet(ss, STATS_SHEET_NAME, STATS_HEADERS);
    
    let visitCount = 0;
    if (statsSheet.getLastRow() > 1) {
      // Get the last count
      visitCount = statsSheet.getRange(statsSheet.getLastRow(), 2).getValue();
    }
    
    // Increment and log new visit
    visitCount++;
    statsSheet.appendRow([new Date(), visitCount]);
    
    return visitCount;
  } catch (e) {
    Logger.log(`Error recording visit: ${e}`);
    // Don't throw an error, just fail silently
    return null;
  }
}

/**
 * Fetches dashboard statistics.
 * @returns {object} An object with stats (total, registered, byRoom).
 */
function getDashboardStats() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const waitingSheet = getOrCreateSheet(ss, WAITING_SHEET_NAME, WAITING_HEADERS);
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);

    // Get data from waiting list
    // FIX: Check row count *before* calling getRange to avoid error on empty sheet
    const waitingData = (waitingSheet.getLastRow() > 1) 
      ? waitingSheet.getRange(2, 1, waitingSheet.getLastRow() - 1, waitingSheet.getLastColumn()).getValues() 
      : [];
    
    // Get data from registered list
    // FIX: Check row count *before* calling getRange to avoid error on empty sheet
    const registeredData = (registeredSheet.getLastRow() > 1) 
      ? registeredSheet.getRange(2, 1, registeredSheet.getLastRow() - 1, registeredSheet.getLastColumn()).getValues() 
      : [];

    const stats = {
      total: waitingData.length,
      registered: registeredData.length,
      byRoom: {}
    };

    const roomIndex = WAITING_HEADERS.indexOf("ห้องที่"); // Find column index
    if (roomIndex === -1) {
      throw new Error("Column 'ห้องที่' not found in waiting list.");
    }
    const citizenIdIndex = WAITING_HEADERS.indexOf("เลขบัตรประจำตัวประชาชน");
    if (citizenIdIndex === -1) {
      throw new Error("Column 'เลขบัตรประจำตัวประชาชน' not found in waiting list.");
    }

    // Get list of registered citizen IDs for quick lookup
    const registeredCitizenIdIndex = REGISTERED_HEADERS.indexOf("RegisteredByCitizenId");
    if (registeredCitizenIdIndex === -1) {
      throw new Error("Column 'RegisteredByCitizenId' not found in registered list.");
    }
    const registeredIds = new Set(registeredData.map(row => row[registeredCitizenIdIndex]));

    // Initialize rooms
    for (let i = 1; i <= 13; i++) {
      const roomName = `ม.1/${i}`;
      stats.byRoom[roomName] = { total: 0, registered: 0 };
    }

    // Process waiting list
    waitingData.forEach(row => {
      const room = row[roomIndex]; // Get room from the correct column
      const citizenId = row[citizenIdIndex]; // Get citizen ID

      if (room && stats.byRoom[room]) {
        stats.byRoom[room].total++;
        if (registeredIds.has(citizenId)) {
          stats.byRoom[room].registered++;
        }
      } else if (room) {
        // Handle unexpected room names (e.g., if data is not clean)
        if (!stats.byRoom[room]) {
           stats.byRoom[room] = { total: 1, registered: 0 };
           if (registeredIds.has(citizenId)) {
             stats.byRoom[room].registered = 1;
           }
        }
      }
    });

    return stats;

  } catch (e) {
    Logger.log(`Error in getDashboardStats: ${e}`);
    return { error: e.message };
  }
}

/**
 * Checks if a student ID exists in the waiting list.
 * @param {string} studentId - The student's 13-digit citizen ID.
 * @returns {object} An object with student data if found, or error/not_found message.
 */
function checkStudentId(studentId) {
  try {
    if (!studentId || studentId.length !== 13) {
      return { status: "error", message: "รหัสบัตรประชาชนไม่ถูกต้อง (ต้องมี 13 หลัก)" };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // 1. Check if already registered
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);
    if (registeredSheet.getLastRow() > 1) {
      const registeredData = registeredSheet.getRange(2, 1, registeredSheet.getLastRow() - 1, registeredSheet.getLastColumn()).getValues();
      const citizenIdCol = REGISTERED_HEADERS.indexOf("RegisteredByCitizenId");
      // +++ ADD THESE +++
      const prefixThCol = REGISTERED_HEADERS.indexOf("prefixTh");
      const firstNameThCol = REGISTERED_HEADERS.indexOf("firstNameTh");
      const lastNameThCol = REGISTERED_HEADERS.indexOf("lastNameTh");
      const roomCol = REGISTERED_HEADERS.indexOf("room");
      // +++ END ADD +++
      
      if (citizenIdCol === -1) throw new Error("Header 'RegisteredByCitizenId' not found.");
      
      // +++ MODIFIED: Find the actual row if registered +++
      for (let i = 0; i < registeredData.length; i++) {
        const row = registeredData[i];
        if (row[citizenIdCol] == studentId) {
          const rowNumber = i + 2; // +2 because data starts at row 2
          return {
            status: "registered",
            message: "นักเรียนคนนี้ได้ทำการมอบตัวเสร็จสิ้นแล้ว",
            rowNumber: rowNumber, // Send back the row number
            // +++ ADD THIS 'data' OBJECT +++
            data: {
              citizenId: row[citizenIdCol],
              prefixTh: row[prefixThCol],
              firstNameTh: row[firstNameThCol],
              lastNameTh: row[lastNameThCol],
              room: row[roomCol]
            }
            // +++ END ADD +++
          };
        }
      }
      // +++ END MODIFIED +++
    }

    // 2. Check in waiting list
    const waitingSheet = getOrCreateSheet(ss, WAITING_SHEET_NAME, WAITING_HEADERS);
    if (waitingSheet.getLastRow() < 2) { // No data
      return { status: "not_found", message: "ไม่พบข้อมูลนักเรียน (ชีตรายชื่อว่างเปล่า)" };
    }
    
    const data = waitingSheet.getRange(2, 1, waitingSheet.getLastRow() - 1, waitingSheet.getLastColumn()).getValues();
    const citizenIdCol = WAITING_HEADERS.indexOf("เลขบัตรประจำตัวประชาชน");
    
    if (citizenIdCol === -1) throw new Error("Header 'เลขบัตรประจำตัวประชาชน' not found.");

    for (const row of data) {
      if (row[citizenIdCol] == studentId) {
        return {
          status: "found",
          data: {
            citizenId: row[WAITING_HEADERS.indexOf("เลขบัตรประจำตัวประชาชน")],
            prefixTh: row[WAITING_HEADERS.indexOf("คำนำหน้า")],
            firstNameTh: row[WAITING_HEADERS.indexOf("ชื่อ")],
            lastNameTh: row[WAITING_HEADERS.indexOf("นามสกุล")],
            room: row[WAITING_HEADERS.indexOf("ห้องที่")]
          }
        };
      }
    }

    // 3. Not found
    return { status: "not_found", message: "ไม่พบข้อมูลนักเรียน กรุณาติดต่อผู้ดูแลระบบ" };

  } catch (e) {
    Logger.log(`Error in checkStudentId: ${e}`);
    return { status: "error", message: e.message };
  }
}


/**
 * Saves the uploaded image file to Google Drive.
 * @param {object} fileData - Object containing base64Data and mimeType.
 * @param {string} studentId - The student's citizen ID, used for filename.
 * @returns {string} The URL of the saved file.
 */
function saveImageToDrive(fileData, studentId) {
  try {
    const { base64Data, mimeType } = fileData;
    const folder = getOrCreateFolder(IMAGE_FOLDER_NAME);
    
    const decodedData = Utilities.base64Decode(base64Data);
    const blob = Utilities.newBlob(decodedData, mimeType, `${studentId}_photo.png`);
    
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // +++ MODIFIED: Return the direct access URL +++
    // Return the file's direct access URL
    return `https://drive.google.com/uc?id=${file.getId()}`;
    // +++ END MODIFIED +++

  } catch (e) {
    Logger.log(`Error in saveImageToDrive: ${e}`);
    throw new Error(`Failed to save image: ${e.message}`);
  }
}


/**
 * Submits the registration form data to the "RegisteredStudents" sheet.
 * @param {object} formData - The form data object.
 * @param {object} studentInfo - The pre-filled student info.
 * @param {object} fileData - The image file data (base64Data, mimeType).
 * @returns {object} A success or error object.
 */
function submitRegistrationForm(formData, studentInfo, fileData) {
  try {
    // 1. Save the image
    const imageUrl = saveImageToDrive(fileData, studentInfo.citizenId);

    // 2. Prepare the data row
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);
    
    const newRow = [];
    
    // Map headers to data
    REGISTERED_HEADERS.forEach(header => {
      if (header === "Timestamp") {
        newRow.push(new Date());
      } else if (header === "RegisteredByCitizenId") {
        newRow.push(studentInfo.citizenId);
      } else if (header === "StudentPhotoUrl") {
        newRow.push(imageUrl);
      } else if (header in studentInfo) {
        newRow.push(studentInfo[header]);
      } else if (header in formData) {
        // Handle array data (like checkboxes)
        if (Array.isArray(formData[header])) {
          newRow.push(formData[header].join(', '));
        } else {
          newRow.push(formData[header]);
        }
      } else {
        newRow.push(""); // Add placeholder for any missing fields
      }
    });

    // 3. Append the row to the sheet
    registeredSheet.appendRow(newRow);
    
    return { status: "success", message: "บันทึกข้อมูลการมอบตัวเรียบร้อยแล้ว!" };

  } catch (e) {
    Logger.log(`Error in submitRegistrationForm: ${e}`);
    return { status: "error", message: `เกิดข้อผิดพลาดในการบันทึก: ${e.message}` };
  }
}


// +++ NEW FUNCTION: updateStudentRegistration +++
/**
 * Updates an existing student registration.
 * @param {number} rowNumber - The sheet row number to update.
 * @param {object} formData - The new form data object.
 * @param {object} fileData - New image file data (or null if not changed).
 * @param {object} studentInfo - The original student info (citizenId, room, etc.).
 * @returns {object} A success or error object.
 */
function updateStudentRegistration(rowNumber, formData, fileData, studentInfo) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);
    
    const range = registeredSheet.getRange(rowNumber, 1, 1, registeredSheet.getLastColumn());
    const oldValues = range.getValues()[0];
    
    // Get existing image URL
    let imageUrl = oldValues[REGISTERED_HEADERS.indexOf("StudentPhotoUrl")];
    
    // 1. Save new image if one was uploaded
    if (fileData) {
      imageUrl = saveImageToDrive(fileData, studentInfo.citizenId);
    }

    // 2. Prepare the data row
    const newRow = [];
    
    // Map headers to data
    REGISTERED_HEADERS.forEach(header => {
      // Preserve original system info
      if (header === "Timestamp") {
        newRow.push(oldValues[REGISTERED_HEADERS.indexOf("Timestamp")]); // Keep original timestamp
      } else if (header === "RegisteredByCitizenId") {
        newRow.push(oldValues[REGISTERED_HEADERS.indexOf("RegisteredByCitizenId")]); // Keep original ID
      } else if (header === "StudentPhotoUrl") {
        newRow.push(imageUrl); // Use new or existing image URL
      } else if (header in studentInfo) {
        newRow.push(studentInfo[header]); // Use original student info
      } else if (header in formData) {
        // Handle array data (like checkboxes)
        if (Array.isArray(formData[header])) {
          newRow.push(formData[header].join(', '));
        } else {
          newRow.push(formData[header]);
        }
      } else {
        // This field wasn't in the form, use the old value
        const oldIndex = REGISTERED_HEADERS.indexOf(header);
        newRow.push(oldValues[oldIndex]);
      }
    });

    // 3. Set the new values
    range.setValues([newRow]);
    
    return { status: "success", message: "อัปเดตข้อมูลการมอบตัวเรียบร้อยแล้ว!" };

  } catch (e) {
    Logger.log(`Error in updateStudentRegistration: ${e}`);
    return { status: "error", message: `เกิดข้อผิดพลาดในการอัปเดต: ${e.message}` };
  }
}
// +++ END NEW FUNCTION +++


/**
 * Handles user login for admins and teachers.
 * @param {string} username - The provided username.
 * @param {string} password - The provided password.
 * @returns {object} User data if login is successful, or an error object.
 */
function login(username, password) {
  try {
    // +++ NEW: Check for hardcoded root admin first +++
    if (username === ROOT_ADMIN_USER && password === ROOT_ADMIN_PASS) {
      Logger.log("Root admin login successful.");
      return {
        status: "success",
        user: {
          username: ROOT_ADMIN_USER,
          role: "admin",
          classAccess: "all"
        }
      };
    }
    // +++ END NEW +++

    // If not root admin, check the sheet
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const adminSheet = getOrCreateSheet(ss, ADMIN_SHEET_NAME, ADMIN_HEADERS);

    if (adminSheet.getLastRow() < 2) {
      return { status: "error", message: "ยังไม่มีข้อมูลผู้ใช้งานในระบบ" };
    }

    const data = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, adminSheet.getLastColumn()).getValues();
    
    const userCol = ADMIN_HEADERS.indexOf("Username");
    const passCol = ADMIN_HEADERS.indexOf("Password");
    const roleCol = ADMIN_HEADERS.indexOf("Role");
    const accessCol = ADMIN_HEADERS.indexOf("ClassAccess");

    for (const row of data) {
      if (row[userCol] === username && row[passCol] === password) {
        return {
          status: "success",
          user: {
            username: row[userCol],
            role: row[roleCol],
            classAccess: row[accessCol]
          }
        };
      }
    }

    return { status: "error", message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" };

  } catch (e) {
    Logger.log(`Error in login: ${e}`);
    return { status: "error", message: e.message };
  }
}


/**
 * Fetches the list of registered students based on user role.
 * @param {object} user - The logged-in user object.
 * @returns {object} An object containing the list of students or an error.
 */
function getRegisteredStudents(user) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);
    const waitingSheet = getOrCreateSheet(ss, WAITING_SHEET_NAME, WAITING_HEADERS);

    // +++ NEW: Define unified headers for the client +++
    const UNIFIED_HEADERS = [
      'citizenId', 
      'prefixTh', 
      'firstNameTh', 
      'lastNameTh', 
      'room', 
      'status',             // "มอบตัวแล้ว" or "รอมอบตัว"
      'registeredRowNumber',// Row number in registeredSheet (or null)
      'isRegistered'        // true or false
    ];
    // +++ END NEW +++
    
    // Get data
    const registeredData = (registeredSheet.getLastRow() > 1) 
      ? registeredSheet.getRange(2, 1, registeredSheet.getLastRow() - 1, registeredSheet.getLastColumn()).getValues() 
      : [];
    const waitingData = (waitingSheet.getLastRow() > 1)
      ? waitingSheet.getRange(2, 1, waitingSheet.getLastRow() - 1, waitingSheet.getLastColumn()).getValues()
      : [];

    // Get header indices for mapping
    const regIndices = {
      citizenId: REGISTERED_HEADERS.indexOf("RegisteredByCitizenId"),
      prefixTh: REGISTERED_HEADERS.indexOf("prefixTh"),
      firstNameTh: REGISTERED_HEADERS.indexOf("firstNameTh"),
      lastNameTh: REGISTERED_HEADERS.indexOf("lastNameTh"),
      room: REGISTERED_HEADERS.indexOf("room")
    };
    
    const waitIndices = {
      citizenId: WAITING_HEADERS.indexOf("เลขบัตรประจำตัวประชาชน"),
      prefixTh: WAITING_HEADERS.indexOf("คำนำหน้า"),
      firstNameTh: WAITING_HEADERS.indexOf("ชื่อ"),
      lastNameTh: WAITING_HEADERS.indexOf("นามสกุล"),
      room: WAITING_HEADERS.indexOf("ห้องที่")
    };

    const combinedDataArray = [];
    const registeredIds = new Set();

    // 1. Process registered students
    registeredData.forEach((row, index) => {
      const citizenId = row[regIndices.citizenId];
      if (!citizenId) return; // Skip rows without ID

      const newRow = [
        citizenId,
        row[regIndices.prefixTh],
        row[regIndices.firstNameTh],
        row[regIndices.lastNameTh],
        row[regIndices.room],
        "มอบตัวแล้ว",
        index + 2, // Actual sheet row number
        true
      ];
      combinedDataArray.push(newRow);
      registeredIds.add(citizenId.toString());
    });

    // 2. Process waiting students (only if not already registered)
    waitingData.forEach((row, index) => {
      const citizenId = row[waitIndices.citizenId];
      if (!citizenId || registeredIds.has(citizenId.toString())) {
        return; // Skip if no ID or already in registered list
      }

      const newRow = [
        citizenId,
        row[waitIndices.prefixTh],
        row[waitIndices.firstNameTh],
        row[waitIndices.lastNameTh],
        row[waitIndices.room],
        "รอมอบตัว",
        null, // No row number in registered sheet
        false
      ];
      combinedDataArray.push(newRow);
    });

    // 3. Filter data based on user role
    let filteredData = combinedDataArray;
    if (user.role === "teacher") {
      const roomIndex = UNIFIED_HEADERS.indexOf("room");
      filteredData = combinedDataArray.filter(row => row[roomIndex] === user.classAccess);
    }
    
    // Admin (user.role === "admin") gets the full list (no filter needed)

    return { status: "success", data: filteredData, headers: UNIFIED_HEADERS };
    
  } catch (e) {
    Logger.log(`Error in getRegisteredStudents: ${e}`);
    return { status: "error", message: e.message };
  }
}

/**
 * Deletes a student record from the registered sheet.
 * @param {number} rowNumber - The sheet row number of the student to delete.
 * @param {object} user - The logged-in user object for permission checking.
 * @returns {object} A success or error object.
 */
function deleteStudent(rowNumber, user) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);

    // Permission check (simple version)
    if (user.role === "admin") {
      // Admin can delete any
      registeredSheet.deleteRow(rowNumber);
      return { status: "success", message: "ลบข้อมูลนักเรียนเรียบร้อยแล้ว" };
    } else if (user.role === "teacher") {
      // Teacher can only delete from their class
      const roomCol = REGISTERED_HEADERS.indexOf("room") + 1; // +1 for 1-based index
      const studentRoom = registeredSheet.getRange(rowNumber, roomCol).getValue();
      
      if (studentRoom === user.classAccess) {
        registeredSheet.deleteRow(rowNumber);
        return { status: "success", message: "ลบข้อมูลนักเรียนเรียบร้อยแล้ว" };
      } else {
        return { status: "error", message: "คุณไม่มีสิทธิ์ลบข้อมูลนักเรียนห้องนี้" };
      }
    }
    
    return { status: "error", message: "ไม่ได้รับอนุญาต" };

  } catch (e) {
    Logger.log(`Error in deleteStudent: ${e}`);
    return { status: "error", message: e.message };
  }
}

/**
 * Updates a student record. (Placeholder - more complex)
 * This is a simplified version. A real app would update specific fields.
 * For now, it just returns a "not implemented" message.
 * @param {number} rowNumber - The row number to update.
 * @param {object} updatedData - The new data.
 * @param {object} user - The logged-in user.
 * @returns {object} A success or error object.
 */
function updateStudent(rowNumber, updatedData, user) {
  // This is complex. For now, let's just log and return.
  Logger.log(`User ${user.username} wants to update row ${rowNumber} with data: ${JSON.stringify(updatedData)}`);
  
  // A real implementation would:
  // 1. Check permissions (admin or correct teacher)
  // 2. Get the range: `registeredSheet.getRange(rowNumber, 1, 1, registeredSheet.getLastColumn())`
  // 3. Get current values: `.getValues()[0]`
  // 4. Map `updatedData` (which would be a simple object {header: value}) to the correct column indices
  // 5. Update the `values` array
  // 6. Set the new values: `range.setValues([newValuesArray])`
  
  return { status: "info", message: "ฟังก์ชันแก้ไขข้อมูลยังไม่เปิดใช้งาน" };
  // return { status: "error", message: "Not Implemented Yet" };
}


/**
 * Fetches, adds, updates, or deletes admin/teacher users.
 * Only accessible by admins.
 * @param {string} action - "get", "add", "delete", "update".
 * @param {object} userData - Data for the action (e.g., user info for 'add').
 * @param {object} user - The logged-in admin user.
 * @returns {object} Result of the action.
 */
function manageAdminUser(action, payload, user) {
  try {
    if (user.role !== "admin") {
      return { status: "error", message: "คุณต้องเป็นผู้ดูแลระบบเท่านั้น" };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const adminSheet = getOrCreateSheet(ss, ADMIN_SHEET_NAME, ADMIN_HEADERS);
    const data = (adminSheet.getLastRow() > 1) ? adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, adminSheet.getLastColumn()).getValues() : [];
    
    // Add row number to data for editing/deleting
    const dataWithRowNumber = data.map((row, index) => {
      return {
        rowNumber: index + 2, // Actual sheet row number
        username: row[ADMIN_HEADERS.indexOf("Username")],
        password: row[ADMIN_HEADERS.indexOf("Password")],
        role: row[ADMIN_HEADERS.indexOf("Role")],
        classAccess: row[ADMIN_HEADERS.indexOf("ClassAccess")]
      };
    });

    switch (action) {
      case "get":
        return { status: "success", users: dataWithRowNumber };
        
      case "add":
        if (!payload.username || !payload.password || !payload.role) {
          return { status: "error", message: "ข้อมูลไม่ครบถ้วน" };
        }

        // +++ NEW: Prevent adding user with same name as root admin +++
        if (payload.username === ROOT_ADMIN_USER) {
          return { status: "error", message: "ชื่อผู้ใช้นี้ (admin) ถูกสงวนไว้สำหรับผู้ดูแลระบบหลัก" };
        }
        // +++ END NEW +++

        // Check if user exists
        if (dataWithRowNumber.some(u => u.username === payload.username)) {
           return { status: "error", message: "ชื่อผู้ใช้นี้มีอยู่แล้ว" };
        }
        
        // +++ NEW VALIDATION (FOR ADD) +++
        let finalAddClassAccess = payload.classAccess || "";
        if (payload.role === 'admin') {
          finalAddClassAccess = 'all';
        } else if (payload.role === 'teacher') {
          if (!finalAddClassAccess) {
            return { status: "error", message: "ครูที่ปรึกษาต้องมี Class Access" };
          }
          if (finalAddClassAccess.toLowerCase() === 'all') {
            return { status: "error", message: "ครูที่ปรึกษาไม่สามารถใช้สิทธิ์ \"all\" ได้" };
          }
        }
        // +++ END NEW VALIDATION +++

        adminSheet.appendRow([payload.username, payload.password, payload.role, finalAddClassAccess]); // <<< Use validated value
        return { status: "success", message: "เพิ่มผู้ใช้เรียบร้อยแล้ว" };

      case "delete":
        if (!payload.rowNumber) {
          return { status: "error", message: "ไม่พบแถวที่ต้องการลบ" };
        }
        // Cannot delete self (assuming admin is row 2, or check username)
        const userToDelete = dataWithRowNumber.find(u => u.rowNumber == payload.rowNumber);
        if (userToDelete.username === user.username) {
            return { status: "error", message: "ไม่สามารถลบตัวเองได้" };
        }
        
        adminSheet.deleteRow(payload.rowNumber);
        return { status: "success", message: "ลบผู้ใช้เรียบร้อยแล้ว" };
        
      // +++ MODIFIED CASE +++
      case "update":
        // Check for new payload property
        if (!payload.rowNumber || !payload.newUsername || !payload.newPassword || typeof payload.newClassAccess === 'undefined') {
          return { status: "error", message: "ข้อมูลสำหรับอัปเดตไม่ครบถ้วน" };
        }
        
        // Destructure new property
        const { rowNumber, newUsername, newPassword, newClassAccess } = payload;
        
        // Find the row to update
        const range = adminSheet.getRange(rowNumber, 1, 1, adminSheet.getLastColumn());
        const values = range.getValues()[0];
        
        const userIndex = ADMIN_HEADERS.indexOf("Username");
        const passIndex = ADMIN_HEADERS.indexOf("Password");
        const roleIndex = ADMIN_HEADERS.indexOf("Role"); // <<< GET ROLE INDEX
        const classAccessIndex = ADMIN_HEADERS.indexOf("ClassAccess"); // <<< ADDED
        
        const oldUsername = values[userIndex];
        const editedUserRole = values[roleIndex]; // <<< GET THE ROLE
        
        // 1. Check if admin is trying to edit themselves
        if (oldUsername === user.username) {
          return { status: "error", message: "ไม่สามารถแก้ไขข้อมูลผู้ใช้ของตัวเองได้" };
        }
        
        // 2. Check if new username already exists (if it was changed)
        if (newUsername !== oldUsername) {
          const allUsernames = (adminSheet.getLastRow() > 1) 
            ? adminSheet.getRange(2, userIndex + 1, adminSheet.getLastRow() - 1, 1).getValues().map(r => r[0])
            : [];
            
          if (allUsernames.includes(newUsername)) {
            return { status: "error", message: "ชื่อผู้ใช้นี้มีอยู่แล้วในระบบ" };
          }
        }
        
        // +++ MODIFIED SERVER-SIDE VALIDATION (FOR UPDATE) +++
        let finalClassAccess = newClassAccess;
        
        if (editedUserRole === 'admin') {
          finalClassAccess = 'all'; // Force 'all' for admin, regardless of payload
        } else if (editedUserRole === 'teacher') {
          if (!finalClassAccess) { // Check if it's empty, null, or undefined
            return { status: "error", message: "ไม่สามารถบันทึกได้: ครูที่ปรึกษาต้องมี Class Access" };
          }
          // +++ NEW CHECK +++
          if (finalClassAccess.toLowerCase() === 'all') {
            return { status: "error", message: "ไม่สามารถบันทึกได้: ครูที่ปรึกษาไม่สามารถใช้สิทธิ์ \"all\" ได้" };
          }
          // +++ END NEW CHECK +++
        }
        // +++ END MODIFIED VALIDATION +++
        
        // 3. Update the values
        values[userIndex] = newUsername;
        values[passIndex] = newPassword;
        values[classAccessIndex] = finalClassAccess; // <<< USE THE VALIDATED VALUE
        range.setValues([values]);
        
        return { status: "success", message: "อัปเดตข้อมูลผู้ใช้เรียบร้อยแล้ว" };
      // +++ END MODIFIED CASE +++
        
      default:
        return { status: "error", message: "ไม่รู้จักคำสั่ง" };
    }
  } catch (e) {
    Logger.log(`Error in manageAdminUser: ${e}`);
    return { status: "error", message: e.message };
  }
}


// +++ NEW FUNCTION: manageWelcomeCard +++
/**
 * Manages welcome cards (CRUD and activation).
 * Only accessible by admins.
 * @param {string} action - "get", "add", "delete", "update", "setActive", "deactivate".
 * @param {object} payload - Data for the action.
 * @param {object} user - The logged-in admin user.
 * @returns {object} Result of the action.
 */
function manageWelcomeCard(action, payload, user) {
  try {
    if (user.role !== "admin") {
      return { status: "error", message: "คุณต้องเป็นผู้ดูแลระบบเท่านั้น" };
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, WELCOME_CARD_SHEET_NAME, WELCOME_CARD_HEADERS);
    const headers = WELCOME_CARD_HEADERS;
    const titleIndex = headers.indexOf("Title");
    const msgIndex = headers.indexOf("Message");
    const iconIndex = headers.indexOf("IconName");
    const activeIndex = headers.indexOf("IsActive");
    
    switch (action) {
      case "get": {
        const data = (sheet.getLastRow() > 1) ? sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues() : [];
        const dataWithRowNumber = data.map((row, index) => {
          return {
            rowNumber: index + 2,
            title: row[titleIndex],
            message: row[msgIndex],
            iconName: row[iconIndex],
            isActive: row[activeIndex]
          };
        });
        return { status: "success", cards: dataWithRowNumber };
      }
        
      case "add": {
        if (!payload.title || !payload.message || !payload.iconName) {
          return { status: "error", message: "ข้อมูลไม่ครบถ้วน" };
        }
        sheet.appendRow([payload.title, payload.message, payload.iconName, false]); // Always add as inactive
        return { status: "success", message: "เพิ่มการ์ดต้อนรับเรียบร้อยแล้ว" };
      }
      case "update": {
        if (!payload.rowNumber || !payload.title || !payload.message || !payload.iconName) {
          return { status: "error", message: "ข้อมูลสำหรับอัปเดตไม่ครบถ้วน" };
        }
        const range = sheet.getRange(payload.rowNumber, 1, 1, headers.length);
        const values = range.getValues()[0];
        values[titleIndex] = payload.title;
        values[msgIndex] = payload.message;
        values[iconIndex] = payload.iconName;
        // isActive (values[activeIndex]) is not changed here
        range.setValues([values]);
        return { status: "success", message: "อัปเดตการ์ดต้อนรับเรียบร้อยแล้ว" };
      }
      case "delete": {
        if (!payload.rowNumber) {
          return { status: "error", message: "ไม่พบแถวที่ต้องการลบ" };
        }
        sheet.deleteRow(payload.rowNumber);
        return { status: "success", message: "ลบการ์ดต้อนรับเรียบร้อยแล้ว" };
      }
      case "setActive": {
        if (!payload.rowNumber) {
          return { status: "error", message: "ไม่พบแถว" };
        }
        if (sheet.getLastRow() < 2) {
          return { status: "error", message: "ไม่พบข้อมูล" };
        }
        // 1. (REMOVED) Set all to false
        /*
        const allActiveRange = sheet.getRange(2, activeIndex + 1, sheet.getLastRow() - 1, 1);
        allActiveRange.setValue(false);
        */
        
        // 2. Set target row to true
        const targetActiveCell = sheet.getRange(payload.rowNumber, activeIndex + 1);
        targetActiveCell.setValue(true);
        return { status: "success", message: "เปิดใช้งานการ์ดต้อนรับแล้ว" };
      }
      case "deactivate": {
        if (!payload.rowNumber) {
          return { status: "error", message: "ไม่พบแถว" };
        }
        const targetActiveCell = sheet.getRange(payload.rowNumber, activeIndex + 1);
        targetActiveCell.setValue(false);
        return { status: "success", message: "ปิดใช้งานการ์ดต้อนรับแล้ว" };
      }
      default:
        return { status: "error", message: "ไม่รู้จักคำสั่ง" };
    }
  } catch (e) {
    Logger.log(`Error in manageWelcomeCard: ${e}`);
    return { status: "error", message: e.message };
  }
}
// +++ END NEW FUNCTION +++


/**
 * Fetches all data for a single student by their row number.
 * @param {number} rowNumber - The sheet row number.
 * @returns {object} An object mapping headers to values.
 */
function getStudentDataByRow(rowNumber) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const registeredSheet = getOrCreateSheet(ss, REGISTERED_SHEET_NAME, REGISTERED_HEADERS);
    
    if (rowNumber < 2 || rowNumber > registeredSheet.getLastRow()) {
      throw new Error("Row number is out of bounds.");
    }

    const data = registeredSheet.getRange(rowNumber, 1, 1, registeredSheet.getLastColumn()).getValues()[0];
    const studentData = {};
    
    REGISTERED_HEADERS.forEach((header, index) => {
      let value = data[index];
      
      // +++ MODIFIED: Handle Date objects +++
      if (value instanceof Date) {
        if (header === "dob") {
          // <input type="date"> requires yyyy-MM-dd format
          value = Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
        } else {
          // Other dates can be formatted as dd/MM/yyyy
          value = Utilities.formatDate(value, Session.getScriptTimeZone(), "dd/MM/yyyy");
        }
      }
      // +++ END MODIFIED +++
      
      // +++ NEW: Extract File ID from Photo URL +++
      if (header === "StudentPhotoUrl" && value) {
        const fileIdMatch = value.match(/id=([a-zA-Z0-9_-]+)/);
        if (fileIdMatch && fileIdMatch[1]) {
          studentData["StudentPhotoFileId"] = fileIdMatch[1]; // Add a new key
        }
      }
      // +++ END NEW +++
      
      studentData[header] = value;
    });
    
    return { status: "success", data: studentData };

  } catch (e) {
    Logger.log(`Error in getStudentDataByRow: ${e}`);
    return { status: "error", message: e.message };
  }
}

// +++ NEW FUNCTION +++
/**
 * Gets a Google Drive image as a Base64 string.
 * @param {string} fileId - The ID of the file in Google Drive.
 * @returns {string} A Base64-encoded string of the image.
 */
function getImageAsBase64(fileId) {
  try {
    if (!fileId) {
      throw new Error("No File ID provided.");
    }
    const file = DriveApp.getFileById(fileId);
    const blob = file.getBlob();
    // Return only the Base64 data, assume PNG for simplicity on client
    return Utilities.base64Encode(blob.getBytes());
  } catch (e) {
    Logger.log(`Error in getImageAsBase64: ${e.message}`);
    // Return null or throw, let's return null to avoid breaking client
    return null;
  }
}
// +++ END NEW FUNCTION +++


/**
 * Creates a student report by copying a template and replacing placeholders.
 * @param {number} rowNumber - The row number of the student in "RegisteredStudents" sheet.
 * @returns {object} An object with the URL of the new document or an error.
 */
function handlePrintStudent(rowNumber) {
  try {
    // 1. Get student data
    const studentDataResult = getStudentDataByRow(rowNumber);
    if (studentDataResult.status !== "success") {
      throw new Error(studentDataResult.message);
    }
    const data = studentDataResult.data;

    // 2. Get template and destination folder
    const templateFile = DriveApp.getFileById(TEMPLATE_DOC_ID);
    const reportFolder = getOrCreateFolder(REPORT_FOLDER_NAME);

    // 3. Create a new file name
    const newFileName = `รายงานมอบตัว - ${data.prefixTh || ''}${data.firstNameTh || ''} ${data.lastNameTh || ''}`;
    
    // 4. Copy the template (This will be a temporary Google Doc)
    const newFile = templateFile.makeCopy(newFileName, reportFolder); // <<< CHANGED: This is now a temp GDoc
    const newDoc = DocumentApp.openById(newFile.getId());
    const body = newDoc.getBody();

    // --- REMOVED ---
    // Removed the try...catch block for setFontFamily("TH Sarabun PSK")
    // because the font MUST be set in the template document itself.
    // --- END REMOVED ---

    // 5. Replace placeholders
    // +++ MODIFIED: Use the PRINT_PLACEHOLDERS map +++
    REGISTERED_HEADERS.forEach(header => {
      // Get the short placeholder (e.g., "fTh") from the map
      const shortPlaceholder = PRINT_PLACEHOLDERS[header];
      
      // If for some reason a header is missing from the map,
      // fall back to the old method (but log it)
      if (!shortPlaceholder) {
        Logger.log(`Warning: Header "${header}" not found in PRINT_PLACEHOLDERS map.`);
        const placeholder = `{${header}}`;
        let value = data[header] || "";
        body.replaceText(placeholder, value);
        return; // Skip to next iteration
      }

      const placeholder = `{${shortPlaceholder}}`; // e.g., {fTh}
      let value = data[header] || ""; // Default to empty string if data is null/undefined
      
      // +++ NEW: Format income fields +++
      if (header === "fatherIncome" || header === "motherIncome" || header === "guardianOtherIncome") {
        if (value !== null && value !== undefined && value !== "") {
          let numValue = String(value).replace(/,/g, ''); // Clean existing commas
          if (!isNaN(parseFloat(numValue)) && numValue.length > 0) { // <<< MODIFIED: Added check for empty string
            value = Number(numValue).toLocaleString('en-US'); // e.g., 1000 -> 1,000
          } else {
            value = ""; // Clear if not a valid number
          }
        }
      }
      // +++ END NEW +++
      
      // +++ NEW: Format Date of Birth for printing +++
      if (header === "dob" && value) {
        // The value comes from getStudentDataByRow as "yyyy-MM-dd"
        // We parse it and reformat to Thai Buddhist date.
        try {
          const dateObj = new Date(value);
          const day = dateObj.getDate();
          const monthIndex = dateObj.getMonth();
          const buddhistYear = dateObj.getFullYear() + 543;
          
          // Array of short Thai month names
          const thaiMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
          const thaiMonth = thaiMonths[monthIndex];
          
          value = `${day} ${thaiMonth} ${buddhistYear}`; // e.g., "13 พ.ค. 2540"
        
        } catch (e) {
          Logger.log(`Error formatting DOB for print: ${e}. Using original value: ${value}`);
          // If formatting fails, it will just use the "yyyy-MM-dd" string
        }
      }
      // +++ END NEW +++
      
      // Special handling for boolean-like or specific values
      if (header === "consent" && value === "true") {
          value = "ข้าพเจ้าขอรับรองว่า ข้อมูลเบื้องต้นเป็นความจริงทุกประการ";
      }
      
      // --- MODIFIED LOGIC FOR "OTHER" FIELDS ---
      // Handle "parentStatusOther"
      if (header === "parentStatusOther") {
        if (data["parentStatus"] !== "อื่นๆ") {
           value = ""; // Clear it if parentStatus isn't "อื่นๆ"
        }
      } 
      // Handle "docOther" (The fix is here)
      else if (header === "docOther") {
        const docListString = data["docList"] || "";
        if (!docListString.includes("อื่นๆ")) {
          value = ""; // Clear it if "อื่นๆ" wasn't checked in docList
        }
      }
      // Handle all guardian "other" fields
      else if (header.startsWith("guardianOther")) {
         if (data["guardianType"] !== "อื่นๆ") {
           value = ""; // Clear it if guardianType isn't "อื่นๆ"
         }
      }
      // --- END MODIFIED LOGIC ---

      body.replaceText(placeholder, value);
    });
    
    // --- NEW: Handle Checkbox and Radio Button Placeholders ---
    // This logic replaces individual placeholders (e.g., {c1}, {c2})
    // with a checkmark, based on the *value* of the main field (e.g., data["commuteMethod"]).
    // This allows the template to have "☐ Option 1 {c1}" "☐ Option 2 {c2}"
    
    const CHECK_MARK = "/"; // <<< MODIFIED: Changed "✓" to "/"
    const UNCHECK_MARK = ""; // Use an empty string for "unchecked"

    // Section 1: Disability
    replaceRadioPlaceholders(body, data["disabilityType"], {
      "ไม่มี": "{d1}",
      "มี": "{d2}"
    }, CHECK_MARK, UNCHECK_MARK);

    // Section 3: Current Address
    replaceRadioPlaceholders(body, data["currentAddressType"], {
      "ตามทะเบียนบ้าน": "{a1}",
      "อื่น": "{a2}"
    }, CHECK_MARK, UNCHECK_MARK);

    // Section 4: Commute
    replaceRadioPlaceholders(body, data["commuteMethod"], {
      "เดินเท้า": "{c1}",
      "ผู้ปกครองรับ-ส่ง": "{c2}",
      "รถโดยสารเหมาจ่าย": "{c3}",
      "รถประจำทาง": "{c4}",
      "รถจักรยานยนต์": "{c5}"
    }, CHECK_MARK, UNCHECK_MARK);
    
    // Section 5: Parent Status
    replaceRadioPlaceholders(body, data["parentStatus"], {
      "อยู่ด้วยกัน": "{p1}",
      "บิดาถึงแก่กรรม": "{p2}",
      "มารดาถึงแก่กรรม": "{p3}",
      "บิดาและมารดาถึงแก่กรรม": "{p4}",
      "หย่าร้าง": "{p5}",
      "บิดาแต่งงานใหม่": "{p6}",
      "มารดาแต่งงานใหม่": "{p7}",
      "อื่นๆ": "{p8}"
    }, CHECK_MARK, UNCHECK_MARK);

    // Section 8: Guardian
    replaceRadioPlaceholders(body, data["guardianType"], {
      "บิดา": "{g1}",
      "มารดา": "{g2}",
      "บิดาและมารดา": "{g3}",
      "อื่นๆ": "{g4}"
    }, CHECK_MARK, UNCHECK_MARK);
    
    // Section 9: Doc List (Checkbox)
    replaceCheckboxPlaceholders(body, data["docList"] || "", {
      "สำเนาวุฒิการศึกษา": "{L1}",
      "สำเนาทะเบียนบ้านของนักเรียน": "{L2}",
      "สำเนาบัตรประชาชนนักเรียน": "{L3}",
      "สำเนาสูติบัตร (ใบเกิด) ของนักเรียน": "{L4}",
      "สำเนาบัตรประชาชนบิดา": "{L5}",
      "สำเนาทะเบียนบ้านของบิดา": "{L6}",
      "สำเนาบัตรประชาชนมารดา": "{L7}",
      "สำเนาทะเบียนบ้านของมารดา": "{L8}",
      "สำเนาบัตรประชาชนผู้ปกครอง": "{L9}",
      "สำเนาทะเบียนบ้านของผู้ปกครอง": "{La}",
      "อื่นๆ": "{Lb}"
    }, CHECK_MARK, UNCHECK_MARK);
    
    // --- END NEW SECTION ---
    
    // Handle special cases not in headers
    // Example: Full Name (These must also be short in your template)
    const fullNameTh = `${data.prefixTh || ''}${data.firstNameTh || ''} ${data.lastNameTh || ''}`;
    body.replaceText("{fNTh}", fullNameTh); // Example: {fullNameTh} -> {fNTh}

    const fullNameEn = `${data.prefixEn || ''} ${data.firstNameEn || ''} ${data.lastNameEn || ''}`;
    body.replaceText("{fNEn}", fullNameEn); // Example: {fullNameEn} -> {fNEn}
    
    // --- NEW: Custom Logic for Commute Distance ---
    // This logic handles the user's request to place the distance
    // value into different placeholders based on the selected method.
    try {
      const commuteMethod = data["commuteMethod"] || "";
      const commuteDistance = data["commuteDistance"] || ""; // Get the distance value

      // Define the unique placeholders (max 4 chars)
      const distancePlaceholderMap = {
        "เดินเท้า": "{cMw}",           // Commute Method Walk
        "ผู้ปกครองรับ-ส่ง": "{cMp}",  // Commute Method Parent
        "รถโดยสารเหมาจ่าย": "{cMc}", // Commute Method Charter
        "รถประจำทาง": "{cMb}",     // Commute Method Bus
        "รถจักรยานยนต์": "{cMm}"   // Commute Method Moto
      };

      // Iterate over the map
      Object.keys(distancePlaceholderMap).forEach(methodName => {
        const placeholder = distancePlaceholderMap[methodName];
        
        if (methodName === commuteMethod) {
          // This is the selected method. Put the distance value here.
          body.replaceText(placeholder, commuteDistance);
        } else {
          // This is not the selected method. Clear this placeholder.
          body.replaceText(placeholder, "");
        }
      });
    } catch (commuteErr) {
      Logger.log(`Error during custom commute logic: ${commuteErr}`);
      // Clear all potential placeholders just in case
      body.replaceText("{cMw}", "");
      body.replaceText("{cMp}", "");
      body.replaceText("{cMc}", "");
      body.replaceText("{cMb}", "");
      body.replaceText("{cMm}", "");
    }
    // --- END NEW: Custom Logic for Commute Distance ---

    // +++ REPLACED: "BRUTE FORCE FONT FIX" +++
    // นี่คือการแก้ไขแบบ "ผ่าตัด" (Surgical Fix)
    // เราไม่สามารถใช้ `paragraph.editAsText().setFontFamily()` ได้
    // เพราะ `replaceText` ได้สร้าง Text-Run ใหม่ที่เป็นฟอนต์ Arial
    //
    // วิธีนี้คือการวนซ้ำทุกย่อหน้า (Paragraph)
    // จากนั้นวนซ้ำทุก "ส่วนของข้อความ" (Text Element) ที่อยู่ภายใน
    // และบังคับใช้ฟอนต์ TH Sarabun PSK กับ "ทุกชิ้นส่วน"
    // นี่คือวิธีที่การันตีได้ 100% ว่าจะไม่มีฟอนต์อื่นหลงเหลืออยู่
    try {
      const allParagraphs = body.getParagraphs();
      allParagraphs.forEach(paragraph => {
        
        // วนลูปหา "ชิ้นส่วน" ทั้งหมดในย่อหน้า
        for (let i = 0; i < paragraph.getNumChildren(); i++) {
          const child = paragraph.getChild(i);
          
          // ถ้าชิ้นส่วนนี้เป็น "ข้อความ" (TEXT)
          if (child.getType() === DocumentApp.ElementType.TEXT) {
            const textElement = child.asText();
            
            // บังคับใช้ฟอนต์กับชิ้นส่วนข้อความนี้
            // (สิ่งนี้จะคงสไตล์อื่นๆ เช่น ตัวหนา/ตัวเอียงไว้)
            textElement.setFontFamily("Sarabun");
          }
        }
      });
      Logger.log("SURGICAL FIX: Applied 'Sarabun' to all individual TEXT elements.");
    } catch (fontErr) {
      // บันทึกข้อผิดพลาด แต่ไม่หยุดสคริปต์
      Logger.log(`Could not force-set font 'Sarabun' (Surgical Fix): ${fontErr}.`);
    }
    // +++ END REPLACED FONT FIX +++

    // Handle image replacement (if {StudentPhotoUrl} is a placeholder for an image)
    // This is more complex. For now, we are replacing text.
    // If you want to insert the image, you need a different placeholder.
    // Let's assume you have a placeholder like `{studentImage}`
    
    try {
      const imageUrl = data.StudentPhotoUrl;
      if (imageUrl) {
         // This URL from saveImageToDrive is a view URL, not a direct image.
         // We need to fetch the blob.
         // This might fail dueD to Drive API complexities.
         // A more robust way is to get ID from URL, getFileById, getBlob.
         // For simplicity, let's try fetching the URL.
         
         // Extract ID from URL
         const fileId = imageUrl.match(/id=([a-zA-Z0-9_-]+)/)[1];
         if (fileId) {
            const imageBlob = DriveApp.getFileById(fileId).getBlob();
            // Find the placeholder and replace it
            const paragraphs = body.getParagraphs();
            paragraphs.forEach(p => {
              if (p.getText().includes("{sImg}")) { // Example: {studentImage} -> {sImg}
                p.clear(); // Clear the text
                // Add image, but resizing is tricky.
                const inlineImage = p.insertInlineImage(0, imageBlob);
                // Try to resize to 1.5 inch (approx 144 points)
                const width = 108; // <<< MODIFIED: Changed 144 to 108 (1.5 inches * 72 points/inch)
                const originalWidth = inlineImage.getWidth();
                const originalHeight = inlineImage.getHeight();
                const ratio = width / originalWidth;
                inlineImage.setWidth(width);
                inlineImage.setHeight(originalHeight * ratio);
              }
            });
         }
      }
    } catch (imgErr) {
      Logger.log(`Could not insert image: ${imgErr}`);
      // +++ MODIFIED: Changed fallback from error text to an empty string +++
      body.replaceText("{sImg}", ""); // Example: {studentImage} -> {sImg}
      // +++ END MODIFIED +++
    }


    // 6. Save and close the *Google Doc*

    // +++ NEW: FINAL FONT ENFORCEMENT +++
    // บังคับใช้ฟอนต์ Sarabun อีกครั้ง
    // เพื่อให้แน่ใจว่าทุกอย่างถูกต้อง 100% ก่อนบันทึก
    try {
      Logger.log("Applying FINAL font enforcement (Sarabun) before save...");
      const allParagraphs = body.getParagraphs();
      allParagraphs.forEach(paragraph => {
        for (let i = 0; i < paragraph.getNumChildren(); i++) {
          const child = paragraph.getChild(i);
          if (child.getType() === DocumentApp.ElementType.TEXT) {
            child.asText().setFontFamily("Sarabun");
          }
        }
      });
      Logger.log("FINAL font enforcement complete.");
    } catch (finalFontErr) {
      Logger.log(`Could not apply FINAL font fix: ${finalFontErr}.`);
    }
    // +++ END NEW: FINAL FONT ENFORCEMENT +++

    newDoc.saveAndClose();

    // +++ NEW: Convert to PDF, Save PDF, and Delete Temp GDoc +++
    
    // 7. Get the Google Doc as a PDF Blob
    const pdfBlob = newFile.getBlob().getAs('application/pdf');
    pdfBlob.setName(newFileName + ".pdf");
    
    // 8. Create the PDF file in the folder
    const pdfFile = reportFolder.createFile(pdfBlob);
    pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // 9. Clean up the temporary Google Doc
    newFile.setTrashed(true);
    
    // 10. Return the URL of the *PDF file*
    const url = pdfFile.getUrl();
    // +++ END NEW +++
    
    return { status: "success", url: url };

  } catch (e) {
    Logger.log(`Error in handlePrintStudent: ${e}`);
    return { status: "error", message: e.message };
  }
}

/**
 * Helper function to replace placeholders for radio button groups.
 * @param {Body} body The Google Doc body.
 * @param {string} dataValue The single selected value (e.g., "เดินเท้า").
 * @param {object} placeholderMap A map of {"Value": "{placeholder}"}.
 * @param {string} checkMark The character for "checked".
 * @param {string} uncheckMark The character for "unchecked".
 */
function replaceRadioPlaceholders(body, dataValue, placeholderMap, checkMark, uncheckMark) {
  try {
    Object.keys(placeholderMap).forEach(key => {
      const placeholder = placeholderMap[key];
      if (key === dataValue) {
        body.replaceText(placeholder, checkMark);
      } else {
        body.replaceText(placeholder, uncheckMark);
      }
    });
  } catch (e) {
    Logger.log(`Error in replaceRadioPlaceholders: ${e}`);
  }
}

/**
 * Helper function to replace placeholders for checkbox groups.
 * @param {Body} body The Google Doc body.
 * @param {string} dataString The comma-separated string of selected values (e.g., "val1, val2").
 * @param {object} placeholderMap A map of {"Value": "{placeholder}"}.
 * @param {string} checkMark The character for "checked".
 * @param {string} uncheckMark The character for "unchecked".
 */
function replaceCheckboxPlaceholders(body, dataString, placeholderMap, checkMark, uncheckMark) {
  try {
    Object.keys(placeholderMap).forEach(key => {
      const placeholder = placeholderMap[key];
      // Use includes() for comma-separated list
      if (dataString && dataString.includes(key)) {
        body.replaceText(placeholder, checkMark);
      } else {
        body.replaceText(placeholder, uncheckMark);
      }
    });
  } catch (e) {
    Logger.log(`Error in replaceCheckboxPlaceholders: ${e}`);
  }
}