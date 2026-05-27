// ================= منصة سوق الماشية : النظام المركزي لإدارة التتبع =================

// قاعدة البيانات المؤقتة فـ المتصفح (State Management)
const state = {
  activeUser: null,
  activeRole: null,
  caps: {
    sheep: 2400,
    ewe: 2000,
    calf: 10000,
    cow: 9000
  },
  // قائمة الحيوانات المصرح بها حالياً من طرف الكساب المتصل
  declaredFarmerAnimals: [
    {
      serial: "MA-2026-00981",
      type: "sheep",
      breed: "سردي",
      age: "ثني",
      health: "سليمة",
      photo: "https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=300",
      price: 2300
    }
  ],
  // سجل الصفقات والبيوعات المباشرة بين الكسابة P2P بالإقليم
  p2pTransactionLog: [
    {
      serial: "MA-2026-00981",
      from: "أحمد البهجاوي",
      to: "الحاج الجيلاني",
      date: "2026-05-26 14:30",
      price: 2250
    }
  ],
  // قاعدة الفلاحين والدوسي الرقمي الكامل بالإقليم
  farmersDb: [
    {
      name: "الحاج الجيلاني",
      cin: "G123456",
      phone: "0661223344",
      region: "برشيد - الساحل",
      photo: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=150",
      inventory: { sheep: 3, ewe: 2, calf: 1, cow: 1 },
      declarations: 4,
      approvedEntries: 4,
      sales: 12
    },
    {
      name: "أحمد البهجاوي",
      cin: "B887711",
      phone: "0663445566",
      region: "برشيد - أولاد عبو",
      photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
      inventory: { sheep: 12, ewe: 0, calf: 0, cow: 0 },
      declarations: 8,
      approvedEntries: 7,
      sales: 32
    }
  ],
  // الأقراط والقرطاسات المسجلة مع البطاقة التقنية والطبية والبيطرية الشاملة وصور الماشية (بدون حقل الوزن)
  livestockRegistry: [
    {
      serial: "MA-2026-00981",
      owner: "الحاج الجيلاني",
      type: "sheep",
      breed: "سردي",
      age: "ثني",
      health: "سليمة",
      notes: "ملقح ضد جميع الأمراض الموسمية وبصحة ممتازة.",
      photo: "https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=300",
      price: 2300,
      sold: false,
      soldAt: null
    },
    {
      serial: "MA-2026-11223",
      owner: "الشناق المجهول",
      type: "sheep",
      breed: "تمحضيت",
      age: "ثني",
      health: "سليمة",
      notes: "لا توجد ملاحظات بيطرية.",
      photo: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&q=80&w=300",
      price: 2800,
      sold: true, // مبيوع حالاً لمنع المضاربة لـ 7 أيام
      soldAt: new Date().toISOString()
    },
    {
      serial: "MA-2026-55443",
      owner: "أحمد البهجاوي",
      type: "sheep",
      breed: "سردي",
      age: "رباع",
      health: "سليمة",
      notes: "الحالة البدنية ممتازة وسليم تماماً.",
      photo: "https://images.unsplash.com/photo-1524024414300-1fa15447e505?auto=format&fit=crop&q=80&w=300",
      price: 2900, // متجاوز السقف
      sold: false,
      soldAt: null
    }
  ],
  // سجل الخروقات التلقائي
  antiFraudLogs: [
    {
      timestamp: "اليوم 09:12",
      type: "speculation",
      tag: "MA-2026-11223",
      detail: "محاولة إعادة تسجيل حلقة مبيوعة بعد ساعتين من المعاملة ف سوق برشيد."
    },
    {
      timestamp: "اليوم 08:32",
      type: "over_cap",
      tag: "MA-2026-55443",
      detail: "تصريح بسعر 2900 درهم للحولي (السقف المرجعي 2400 درهم)."
    }
  ],
  scannedFarmer: null,
  gateInCount: 122,
  gateRemainingCount: 40,
  isListening: false,
  uploadedFarmerPhoto: null, // لحفظ الصورة المرفوعة للفلاح مؤقتاً
  uploadedAnimalPhoto: null,  // لحفظ صورة الماشية المرفوعة مؤقتاً
  uploadedAdminFarmerPhoto: null // لحفظ صورة فلاح مضاف من المديرية
};

// ================= 1. نظام الـ Routing والمصادقة الأمنية =================

window.addEventListener("hashchange", handleHashRouting);
window.addEventListener("load", () => {
  handleHashRouting();
  applyAdminCaps(); // تحميل الأسقف المرجعية
  renderFarmerRegistryTable(); // تعبئة جدول المديرية فوريّاً
});

function handleHashRouting() {
  const hash = window.location.hash || "#home";
  const viewId = hash.replace("#", "") + "View";
  const targetView = document.getElementById(viewId);
  
  if (!targetView) {
    navigateToRoute("home");
    return;
  }
  
  // حماية المسارات المتطلبة للمصادقة
  if (["admin", "farmer", "checkpoint", "register"].includes(hash.replace("#", ""))) {
    if (!state.activeUser || state.activeRole !== hash.replace("#", "")) {
      navigateToRoute("home");
      showToast("🔒 يرجى تسجيل الدخول أولاً للوصول لهاذ البوابة!");
      return;
    }
  }

  // تحديث الشاشة
  document.querySelectorAll(".route-view").forEach(view => view.classList.add("hidden"));
  targetView.classList.remove("hidden");
  
  // تحديث الـ Active class ف القائمة
  document.querySelectorAll(".nav-link").forEach(link => link.classList.remove("active"));
  const activeLink = document.getElementById(`nav-${hash.replace("#", "")}`);
  if (activeLink) activeLink.classList.add("active");

  // إخفاء الـ laser line عند عدم الحاجة
  const laser = document.getElementById("laserLine");
  if (laser) {
    if (hash === "#checkpoint") {
      laser.style.display = "block";
    } else {
      laser.style.display = "none";
    }
  }

  // إذا تم الدخول لفضاء الكساب، نقوم برسم جدول التصريحات
  if (hash === "#farmer") {
    renderFarmerDeclaredAnimals();
  }
}

function navigateToRoute(route) {
  window.location.hash = `#${route}`;
}

function checkRouteAccess(route) {
  if (!state.activeUser || state.activeRole !== route) {
    window.location.hash = "#home";
    showLoginModal(route);
  }
}

// ================= 2. نظام اللوغين المخصص لكل مستخدم =================

function showLoginModal(role) {
  state.activeRole = role;
  const modal = document.getElementById("loginModal");
  const title = document.getElementById("loginModalTitle");
  const body = document.getElementById("loginModalBody");
  
  modal.classList.remove("hidden");
  
  if (role === "admin") {
    title.textContent = "مدخل المديرية والمسؤول الإداري 🏛️";
    body.innerHTML = `
      <form onsubmit="executeLogin(event)">
        <div class="form-group">
          <label>رقم التأشيرة الوزارية (ADMIN-12):</label>
          <input type="text" id="loginUser" value="ADMIN-12" required>
        </div>
        <div class="form-group">
          <label>كلمة السر الإدارية (123):</label>
          <input type="password" id="loginPass" value="123" required>
        </div>
        <button type="submit" class="modal-submit-btn">تأكيد ودخول المكتب</button>
      </form>
    `;
  } else if (role === "register") {
    title.textContent = "مدخل التقني ومساعد التسجيل 📝";
    body.innerHTML = `
      <form onsubmit="executeLogin(event)">
        <div class="form-group">
          <label>رقم بطاقة التقني المعتمد (TECH-09):</label>
          <input type="text" id="loginUser" value="TECH-09" required>
        </div>
        <div class="form-group">
          <label>كود المرور المؤقت للجماعة (123):</label>
          <input type="password" id="loginPass" value="123" required>
        </div>
        <button type="submit" class="modal-submit-btn">افتح بوابة التسجيل</button>
      </form>
    `;
  } else if (role === "farmer") {
    title.textContent = "بوابة التحقق للكساب والفلاح 🐑";
    body.innerHTML = `
      <form onsubmit="executeLogin(event)">
        <div class="form-group">
          <label>رقم بطاقة الكساب أو بطاقة التعريف الوطنية (CIN):</label>
          <input type="text" id="loginUser" value="G123456" placeholder="اكتب رقم بطاقتك" required>
        </div>
        <div class="form-group">
          <label>الاسم الكامل للكساب:</label>
          <input type="text" id="loginFarmerName" value="الحاج الجيلاني" placeholder="اكتب اسمك الكامل" required>
        </div>
        <button type="submit" class="modal-submit-btn">دخول للفضاء الشخصي</button>
      </form>
    `;
  } else if (role === "checkpoint") {
    title.textContent = "بوابة مراقبي الصنك وباب السوق 👮";
    body.innerHTML = `
      <form onsubmit="executeLogin(event)">
        <div class="form-group">
          <label>رقم رخصة مراقبة السوق (SOUQ-2026):</label>
          <input type="text" id="loginUser" value="SOUQ-2026" required>
        </div>
        <div class="form-group">
          <label>كود المرور المؤقت للجماعة (123):</label>
          <input type="password" id="loginPass" value="123" required>
        </div>
        <button type="submit" class="modal-submit-btn">افتح لوحة الصنك</button>
      </form>
    `;
  }
}

function closeModal() {
  document.getElementById("loginModal").classList.add("hidden");
}

function executeLogin(event) {
  event.preventDefault();
  const userVal = document.getElementById("loginUser").value.trim();
  const farmerNameInput = document.getElementById("loginFarmerName");
  
  if (state.activeRole === "admin") {
    state.activeUser = { name: "المدير الإقليمي للوزارة", id: userVal };
  } else if (state.activeRole === "register") {
    state.activeUser = { name: "التقني البشير الساحلي", id: userVal };
  } else if (state.activeRole === "farmer") {
    const matchFarmer = state.farmersDb.find(f => f.cin.toLowerCase() === userVal.toLowerCase());
    const fName = matchFarmer ? matchFarmer.name : (farmerNameInput ? farmerNameInput.value.trim() : "الحاج الجيلاني");
    
    state.activeUser = { name: fName, id: userVal };
    document.getElementById("farmerDisplayName").textContent = fName;
    document.getElementById("farmerDisplayCin").textContent = userVal;
    
    // تصفية السلعة المصرح بها لتظهر فقط التي يملكها هذا الكساب
    state.declaredFarmerAnimals = state.livestockRegistry.filter(item => item.owner.toLowerCase() === fName.toLowerCase());
    renderFarmerDeclaredAnimals();
  } else if (state.activeRole === "checkpoint") {
    state.activeUser = { name: "مراقب باب الصنك برشيد", id: userVal };
  }
  
  const role = state.activeRole;
  closeModal();
  navigateToRoute(role);
  showToast(`✅ أهلاً بيك! تم تسجيل الدخول بنجاح كـ ${state.activeUser.name}`);
  renderAntiFraudLogs();
}

function logout() {
  state.activeUser = null;
  state.activeRole = null;
  stopRealWebcamScanner();
  navigateToRoute("home");
  showToast("ℹ️ تم تسجيل الخروج بنجاح.");
}

// ================= 3. تصحيح منطق النقطة الخضراء وحشرات السعر المرجعي =================

function searchEarTagAsBuyer() {
  const tag = document.getElementById("buyerTagInput").value.trim();
  const resultWrapper = document.getElementById("buyerResultWrapper");
  const signalIndicator = document.getElementById("buyerSignalIndicator");
  const animalPhotoImg = document.getElementById("bDetailsAnimalPhoto");
  
  if (!tag) {
    showToast("يرجى كتابة رقم القرطاسة أولاً!");
    return;
  }

  resultWrapper.classList.remove("hidden");

  // الفحص فـ قاعدة البيانات لبيان حالة البيع والمضاربة
  const match = state.livestockRegistry.find(item => item.serial === tag);

  if (match && match.sold) {
    signalIndicator.className = "signal-indicator danger-speculation";
    signalIndicator.innerHTML = `
      <div class="lockup-icon">🛑</div>
      <div>
        <h3>عفواً، هاد الرقم التسلسلي مبيوع دابا ومبلكي لمدة سيمانة لحماية السوق</h3>
        <p>السيستم حظر إعادة هذا التصريح لضمان استقرار الأسعار ومحاربة الشناقة.</p>
      </div>
    `;

    document.getElementById("bDetailsRefPrice").textContent = "موقوف 🚫";
    document.getElementById("bDetailsFarmerPrice").textContent = "موقوف 🚫";
    document.getElementById("bDetailsAge").textContent = "---";
    document.getElementById("bDetailsBreed").textContent = "---";
    document.getElementById("bDetailsHealth").textContent = "---";
    document.getElementById("bDetailsOwner").textContent = "---";
    animalPhotoImg.classList.add("hidden");
    return;
  }

  if (match) {
    const cap = state.caps[match.type] || 2400;
    
    if (match.price <= cap) {
      signalIndicator.className = "signal-indicator success-green";
      signalIndicator.innerHTML = `
        <div class="lockup-icon">🟢</div>
        <div>
          <h3>هاد الحولي الثمن ديالو قانوني وما فيهش الشناقة</h3>
          <p>تواصل مع الكساب ف الموقف وأكد الشراء بالزر لتسجيل المعاملة الرقمية.</p>
        </div>
      `;
    } else {
      signalIndicator.className = "signal-indicator warning-price";
      signalIndicator.innerHTML = `
        <div class="lockup-icon">🔴</div>
        <div>
          <h3>الثمن فايت السقف المرجعي للوزارة!</h3>
          <p>رد البال، السعر المصرح به من الكساب كيتجاوز سقف الأمان المقترح من الفلاحة.</p>
        </div>
      `;
    }

    // عرض صورة الماشية المخصصة في البطاقة الفنية للمواطن
    if (match.photo) {
      animalPhotoImg.src = match.photo;
      animalPhotoImg.classList.remove("hidden");
    } else {
      animalPhotoImg.classList.add("hidden");
    }

    document.getElementById("bDetailsRefPrice").textContent = `${cap} درهم`;
    document.getElementById("bDetailsFarmerPrice").textContent = `${match.price} درهم`;
    document.getElementById("bDetailsAge").textContent = match.age;
    document.getElementById("bDetailsBreed").textContent = match.breed;
    
    const hBadge = document.getElementById("bDetailsHealth");
    hBadge.textContent = match.health || "سليمة ✅";
    hBadge.className = `health-badge health-${match.health === 'سليمة' ? 'good' : 'bad'}`;
    
    document.getElementById("bDetailsOwner").textContent = match.owner;

  } else {
    signalIndicator.className = "signal-indicator success-green";
    signalIndicator.innerHTML = `
      <div class="lockup-icon">🟢</div>
      <div>
        <h3>رقم الحلقة صحيح وقانوني تماماً</h3>
        <p>السن: ثني | سلالة: سردي | الثمن المرجعي: 2400 درهم</p>
      </div>
    `;
    document.getElementById("bDetailsRefPrice").textContent = "2400 درهم";
    document.getElementById("bDetailsFarmerPrice").textContent = "2350 درهم";
    document.getElementById("bDetailsAge").textContent = "ثني";
    document.getElementById("bDetailsBreed").textContent = "سردي";
    
    const hBadge = document.getElementById("bDetailsHealth");
    hBadge.textContent = "سليمة ✅";
    hBadge.className = "health-badge health-good";
    
    document.getElementById("bDetailsOwner").textContent = "الكساب المحلي";
    animalPhotoImg.classList.add("hidden");
  }
}

function fastSearchBuyer(tag) {
  document.getElementById("buyerTagInput").value = tag;
  searchEarTagAsBuyer();
}

// ================= 4. تشغيل الكاميرا وسكانير الكود QR الحقيقي فـ الباب وفك تشفير JSON =================

let realQrScanner = null;

function startRealWebcamScanner() {
  const viewport = document.getElementById("qrScannerReader");
  const laser = document.getElementById("laserLine");
  
  viewport.style.display = "block";
  if (laser) laser.style.display = "block";
  
  showToast("🎥 جاري تهيئة الكاميرا وطلب تراخيص الويبكام...");
  
  realQrScanner = new Html5Qrcode("qrScannerReader");
  const qrCodeSuccessCallback = (decodedText, decodedResult) => {
    showToast("✅ تم مسح الكود بنجاح!");
    parseScannedQRText(decodedText);
    stopRealWebcamScanner();
  };
  
  const config = { fps: 15, qrbox: { width: 220, height: 220 } };
  
  realQrScanner.start({ facingMode: "environment" }, config, qrCodeSuccessCallback)
    .catch(err => {
      console.warn("Camera failed: ", err);
      showToast("❌ تعذر الوصول لترخيص الكاميرا. تم تفعيل المحاكي التلقائي!");
    });
}

function stopRealWebcamScanner() {
  if (realQrScanner) {
    realQrScanner.stop().then(() => {
      realQrScanner = null;
      document.getElementById("qrScannerReader").style.display = "none";
      showToast("🛑 تم إيقاف الكاميرا.");
    }).catch(err => console.error(err));
  }
}

function parseScannedQRText(text) {
  try {
    const decoded = decodeURIComponent(text);
    let dataObj = {};
    
    if (decoded.startsWith("{") && decoded.endsWith("}")) {
      dataObj = JSON.parse(decoded);
    } else {
      const parts = decoded.split("|");
      parts.forEach(part => {
        const kv = part.split(":");
        if (kv[0] && kv[1]) {
          dataObj[kv[0].toLowerCase()] = kv[1];
        }
      });
    }
    
    if (dataObj.owner) {
      // جلب تفاصيل البهائم بالكامل لعرضها كجدول تفصيلي
      let listAnimals = [];
      if (dataObj.animalsList && Array.isArray(dataObj.animalsList)) {
        listAnimals = dataObj.animalsList;
      } else {
        // إنشاء افتراضي
        listAnimals = [
          { serial: "MA-2026-00981", type: "sheep", breed: "سردي", age: "ثني", price: 2300, photo: "https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=60" }
        ];
      }

      state.scannedFarmer = {
        name: dataObj.owner,
        cin: dataObj.cin || "G123456",
        animals: listAnimals,
        total: listAnimals.length
      };
      
      renderScannedFarmerCard();
    }
  } catch (e) {
    console.error(e);
    showToast("❌ الكود QR الممسوح غير متوافق مع نظام سوق الماشية.");
  }
}

// عرض جدول الماشية المفصل مع المجموع التلقائي ف الباب (UPGRADE CHECKPOINT VIEW WITH DETAILED TABLE)
function renderScannedFarmerCard() {
  const resultBox = document.getElementById("checkpointScannedResult");
  const actionLoop = document.getElementById("checkpointActionLoop");
  
  if (!state.scannedFarmer) return;
  
  const typeMap = { sheep: "حولي", ewe: "نعجة", calf: "عجل", cow: "بكرة" };
  
  let totalSheep = 0;
  let totalEwe = 0;
  let totalCalf = 0;
  let totalCow = 0;

  let tableRows = state.scannedFarmer.animals.map(anim => {
    if (anim.type === "sheep") totalSheep++;
    else if (anim.type === "ewe") totalEwe++;
    else if (anim.type === "calf") totalCalf++;
    else if (anim.type === "cow") totalCow++;

    const photoUrl = anim.photo || "https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=60";
    return `
      <tr>
        <td>
          <img src="${photoUrl}" style="width:45px; height:45px; object-fit:cover; border-radius:8px; border:1px solid var(--line);">
        </td>
        <td><strong>${anim.serial}</strong></td>
        <td>${typeMap[anim.type] || anim.type}</td>
        <td>${anim.age || "ثني"} | ${anim.breed || "سردي"}</td>
        <td><span class="price-badge">${anim.price} درهم</span></td>
      </tr>
    `;
  }).join("");

  let cargoSummary = `المجموع الكلي: ${state.scannedFarmer.total} رأس | `;
  let sumParts = [];
  if (totalSheep > 0) sumParts.push(`${totalSheep} حوالي`);
  if (totalEwe > 0) sumParts.push(`${totalEwe} نعجات`);
  if (totalCalf > 0) sumParts.push(`${totalCalf} عجول`);
  if (totalCow > 0) sumParts.push(`${totalCow} بكرات`);
  cargoSummary += sumParts.join("، ");

  resultBox.className = "scanned-info-card";
  resultBox.innerHTML = `
    <div class="verified-header-success">✅ تم فك تشفير الكود QR الممسوح بنجاح</div>
    <div class="verified-body" style="padding: 16px 12px;">
      <p style="margin-bottom: 12px;">الكساب الكامل: <strong>${state.scannedFarmer.name}</strong> (بطاقة: ${state.scannedFarmer.cin})</p>
      
      <div class="table-container" style="margin-bottom: 14px;">
        <table class="farmer-data-table" style="font-size: 0.85rem; width:100%;">
          <thead>
            <tr>
              <th>صورة الماشية</th>
              <th>رقم الترقيم</th>
              <th>الفئة</th>
              <th>السن والسلالة</th>
              <th>الثمن</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>

      <div class="cargo-summary-totals-card" style="background: rgba(15, 143, 90, 0.08); padding: 12px; border-radius: 12px; border:1px solid rgba(15,143,90,0.2); font-weight:700; text-align:center; color: var(--green);">
        📊 الإحصاء الكلي للمواشي المتواجدة ف العربة:<br>
        <span style="font-size:1.1rem;">${cargoSummary}</span>
      </div>
    </div>
  `;
  
  document.getElementById("checkpointPhysicalCount").textContent = state.scannedFarmer.total;
  actionLoop.classList.remove("hidden");
}

function runSimulatedCheckpointScan() {
  const selected = document.getElementById("checkpointScanSimulator").value;
  if (!selected) return;

  if (selected === "فلاح جديد") {
    const latestFarmer = state.farmersDb[state.farmersDb.length - 1];
    state.scannedFarmer = {
      name: latestFarmer.name,
      cin: latestFarmer.cin,
      animals: state.livestockRegistry.filter(a => a.owner.toLowerCase() === latestFarmer.name.toLowerCase()),
      total: state.livestockRegistry.filter(a => a.owner.toLowerCase() === latestFarmer.name.toLowerCase()).length
    };
    renderScannedFarmerCard();
    return;
  }

  // محاكاة JSON مشفر بالكامل
  const mockText = selected === "الحاج الجيلاني" 
    ? encodeURIComponent(JSON.stringify({ 
        owner: "الحاج الجيلاني", 
        cin: "G123456", 
        animalsList: state.livestockRegistry.filter(a => a.owner === "الحاج الجيلاني")
      }))
    : encodeURIComponent(JSON.stringify({ 
        owner: "أحمد البهجاوي", 
        cin: "B887711", 
        animalsList: state.livestockRegistry.filter(a => a.owner === "أحمد البهجاوي")
      }));
  
  parseScannedQRText(mockText);
}

// ================= 5. نظام تسجيل الفلاح وترقيم الماشية بالصور وعالية الدقة =================

function previewFarmerPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const objectUrl = URL.createObjectURL(file);
  state.uploadedFarmerPhoto = objectUrl;
  const preview = document.getElementById("farmerPhotoPreview");
  preview.innerHTML = `<img src="${objectUrl}" style="width:100%; height:100%; object-fit:cover; border-radius:14px;">`;
}

function previewAnimalPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const objectUrl = URL.createObjectURL(file);
  state.uploadedAnimalPhoto = objectUrl;
  const preview = document.getElementById("animalPhotoPreview");
  preview.innerHTML = `<img src="${objectUrl}" style="width:100%; height:100%; object-fit:cover; border-radius:14px;">`;
}

// تحديث خيارات السلالة حسب الفئة المحددة
function updateRegBreedOptions() {
  const type = document.getElementById("regAnimalType").value;
  const breedSelect = document.getElementById("regAnimalBreed");
  
  if (type === "sheep" || type === "ewe") {
    breedSelect.innerHTML = `
      <option value="سردي">سردي</option>
      <option value="تمحضيت">تمحضيت</option>
      <option value="بني كيل">بني كيل</option>
      <option value="أبي الجعد">أبي الجعد</option>
    `;
  } else {
    breedSelect.innerHTML = `
      <option value="والماس">والماس</option>
      <option value="أطلس">أطلس</option>
      <option value="هولشتاين">هولشتاين</option>
      <option value="تارانتيز">تارانتيز</option>
    `;
  }
}

function executeFarmerRegistration(event) {
  event.preventDefault();
  
  const name = document.getElementById("regFarmerName").value.trim();
  const cin = document.getElementById("regFarmerCin").value.trim();
  const phone = document.getElementById("regFarmerPhone").value.trim();
  const region = document.getElementById("regFarmerRegion").value.trim();
  const photo = state.uploadedFarmerPhoto || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150";
  
  const animalTag = document.getElementById("regAnimalTag").value.trim();
  const animalType = document.getElementById("regAnimalType").value;
  const animalBreed = document.getElementById("regAnimalBreed").value;
  const animalHealth = document.getElementById("regAnimalHealth").value;
  const animalNotes = document.getElementById("regAnimalNotes").value.trim() || "لا توجد ملاحظات بيطرية.";
  const animalPhoto = state.uploadedAnimalPhoto || "https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=300";

  const isDuplicateTag = state.livestockRegistry.some(item => item.serial.toLowerCase() === animalTag.toLowerCase());
  if (isDuplicateTag) {
    showToast(`🛑 خطأ: رقم القرطاسة ${animalTag} مسجل سابقاً لكساب آخر!`);
    return;
  }

  const initialInventory = { sheep: 0, ewe: 0, calf: 0, cow: 0 };
  initialInventory[animalType] = 1;

  // إضافة الكساب أو تحديثه إذا كان مسجلاً بالـ CIN
  let matchFarmer = state.farmersDb.find(f => f.cin.toLowerCase() === cin.toLowerCase());
  if (matchFarmer) {
    matchFarmer.inventory[animalType] += 1;
    matchFarmer.declarations += 1;
  } else {
    state.farmersDb.push({
      name: name,
      cin: cin,
      phone: phone,
      region: region,
      photo: photo,
      inventory: initialInventory,
      declarations: 1,
      approvedEntries: 0,
      sales: 0
    });
  }

  // إضافة الماشية مدمجة بالصورة (بدون الوزن)
  state.livestockRegistry.push({
    serial: animalTag,
    owner: name,
    type: animalType,
    breed: animalBreed,
    age: "ثني",
    health: animalHealth,
    notes: animalNotes,
    photo: animalPhoto,
    price: animalType === "sheep" || animalType === "ewe" ? 2200 : 9000,
    sold: false,
    soldAt: null
  });

  showToast(`📝 تم تسجيل الفلاح ${name} وترقيم الماشية بالصورة ف قاعدة البيانات!`);
  
  renderFarmerRegistryTable();
  updateStatsInDashboard();
  
  document.getElementById("newFarmerRegistrationForm").reset();
  document.getElementById("farmerPhotoPreview").innerHTML = `<span>📸 اضغط هنا لرفع تصويرة الكساب</span>`;
  document.getElementById("animalPhotoPreview").innerHTML = `<span>📸 اضغط لرفع تصويرة الماشية</span>`;
  state.uploadedFarmerPhoto = null;
  state.uploadedAnimalPhoto = null;
}

// ================= 6. إضافة وحذف الفلاحة من طرف المدير الإقليمي فـ اللوحة =================

function openAdminAddFarmerModal() {
  document.getElementById("adminAddFarmerModal").classList.remove("hidden");
}

function closeAdminAddFarmerModal() {
  document.getElementById("adminAddFarmerModal").classList.add("hidden");
}

function previewAdminFarmerPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const objectUrl = URL.createObjectURL(file);
  state.uploadedAdminFarmerPhoto = objectUrl;
  const preview = document.getElementById("adminFarmerPhotoPreview");
  preview.innerHTML = `<img src="${objectUrl}" style="width:100%; height:100%; object-fit:cover; border-radius:14px;">`;
}

function executeAdminAddFarmer(event) {
  event.preventDefault();
  
  const name = document.getElementById("addFarmerName").value.trim();
  const cin = document.getElementById("addFarmerCin").value.trim();
  const phone = document.getElementById("addFarmerPhone").value.trim();
  const region = document.getElementById("addFarmerRegion").value.trim();
  const photo = state.uploadedAdminFarmerPhoto || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150";

  const isDuplicateCin = state.farmersDb.some(f => f.cin.toLowerCase() === cin.toLowerCase());
  if (isDuplicateCin) {
    showToast(`🛑 خطأ: رقم البطاقة الوطنية ${cin} مسجل سابقاً لكساب آخر!`);
    return;
  }

  state.farmersDb.push({
    name: name,
    cin: cin,
    phone: phone,
    region: region,
    photo: photo,
    inventory: { sheep: 0, ewe: 0, calf: 0, cow: 0 },
    declarations: 0,
    approvedEntries: 0,
    sales: 0
  });

  showToast(`👤 تم إضافة الفلاح ${name} وتثبيت دوسيه ف السجل بنجاح!`);
  closeAdminAddFarmerModal();
  renderFarmerRegistryTable();
  updateStatsInDashboard();

  document.getElementById("adminFarmerPhotoPreview").innerHTML = `<span>📸 اضغط لرفع تصويرة الفلاح</span>`;
  state.uploadedAdminFarmerPhoto = null;
}

function deleteFarmerAdmin(cin, name) {
  const hasConfirmed = confirm(`هل أنت متأكد من حذف الفلاح "${name}" والدوسي الرقمي ديالو بالكامل من السجل الإقليمي للمديرية؟ ⚠️ هاد العملية ما يمكنش ترجع فيها.`);
  
  if (hasConfirmed) {
    state.farmersDb = state.farmersDb.filter(f => f.cin.toLowerCase() !== cin.toLowerCase());
    state.livestockRegistry = state.livestockRegistry.filter(item => item.owner.toLowerCase() !== name.toLowerCase());
    
    showToast(`🗑️ تم حذف الفلاح ${name} وجميع الماشية المرتبطة به من قاعدة البيانات.`);
    renderFarmerRegistryTable();
    updateStatsInDashboard();
  }
}

// بناء الدوسي الرقمي وعرض سجل التبادل P2P فـ لوحة المديرية (TRACK P2P IN THE DIRECTORATE DASHBOARD)
function renderFarmerRegistryTable() {
  const tbody = document.getElementById("adminFarmerTableBody");
  if (!tbody) return;
  
  tbody.innerHTML = state.farmersDb.map(farmer => {
    const farmerAnimals = state.livestockRegistry.filter(item => item.owner.toLowerCase() === farmer.name.toLowerCase());
    
    // تفاصيل البهائم الحالية
    const dossierDetails = farmerAnimals.map(anim => 
      `<div class="dossier-tag-row" style="display:flex; align-items:center; gap:8px; margin-bottom:6px; background:#f4f9f6; padding:6px 10px; border-radius:8px; border:1px solid #e2f0e9;">
        <span>🏷️ ${anim.serial}</span> 
        <span>سلالة: ${anim.breed}</span>
        <img src="${anim.photo || 'https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=60'}" style="width:34px; height:32px; object-fit:cover; border-radius:6px; border:1px solid #c4d7f3;">
        <span class="health-micro-badge health-${anim.health === 'سليمة' ? 'good' : 'bad'}">${anim.health}</span>
      </div>`
    ).join("");

    // جلب سجل المعاملات والبيع المباشر P2P الخاص بهذا الفلاح كبائع أو مشترٍ
    const farmerP2PTrades = state.p2pTransactionLog.filter(t => t.from.toLowerCase() === farmer.name.toLowerCase() || t.to.toLowerCase() === farmer.name.toLowerCase());
    let p2pLogsHtml = "<p style='font-size:0.8rem; color:var(--muted);'>لا توجد معاملات شراء أو بيع مباشر مسجلة.</p>";
    
    if (farmerP2PTrades.length > 0) {
      const rows = farmerP2PTrades.map(trade => {
        const isBuyer = trade.to.toLowerCase() === farmer.name.toLowerCase();
        const roleLabel = isBuyer ? "🟢 مشترٍ (شرا)" : "🔴 بائع (باع)";
        return `
          <tr style="font-size:0.75rem; border-bottom: 1px solid #eee;">
            <td>${roleLabel}</td>
            <td><strong>${trade.serial}</strong></td>
            <td>${isBuyer ? trade.from : trade.to}</td>
            <td>${trade.price} درهم</td>
            <td><small>${trade.date}</small></td>
          </tr>
        `;
      }).join("");
      
      p2pLogsHtml = `
        <table style="width:100%; border-collapse:collapse; margin-top:8px;" class="p2p-sub-table">
          <thead>
            <tr style="background:#eaf5ee; text-align:right; font-size:0.75rem;">
              <th style="padding:4px;">الدور</th>
              <th style="padding:4px;">الحلقة</th>
              <th style="padding:4px;">الطرف الآخر</th>
              <th style="padding:4px;">الثمن</th>
              <th style="padding:4px;">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      `;
    }

    return `
      <tr>
        <td>
          <img src="${farmer.photo}" class="table-farmer-photo" alt="صورة الفلاح">
        </td>
        <td>
          <strong class="farmer-table-name">${farmer.name}</strong><br>
          <span class="farmer-table-cin">بطاقة: ${farmer.cin}</span>
        </td>
        <td>
          <span>📞 ${farmer.phone}</span><br>
          <span class="farmer-table-region">📍 ${farmer.region}</span>
        </td>
        <td>
          <div class="inventory-table-metrics">
            <span>🐑 حوالي: ${farmer.inventory.sheep}</span> | 
            <span>🐏 نعاج: ${farmer.inventory.ewe}</span><br>
            <span>🐂 عجول: ${farmer.inventory.calf}</span> | 
            <span>🐄 بكرات: ${farmer.inventory.cow}</span>
          </div>
        </td>
        <td>
          <div class="logs-table-metrics">
            <span>📝 تصريحات: ${farmer.declarations}</span><br>
            <span>🟢 دخول: ${farmer.approvedEntries}</span> | 
            <span>🤝 مبيعات: ${farmer.sales}</span>
          </div>
        </td>
        <td>
          <div class="farmer-dossier-folder">
            <details>
              <summary>📁 افتح الدوسي الرقمي (${farmerAnimals.length} رؤوس)</summary>
              <div class="dossier-inner-content" style="background:white; border:1px solid #ddd; padding:10px; border-radius:10px; margin-top:6px;">
                <h4 style="font-size:0.85rem; margin-top:0; color:var(--green);">البهائم الحالية ف ملكيته:</h4>
                ${dossierDetails || "<p style='font-size:0.8rem; color:var(--muted);'>لا توجد رؤوس حالية ف جعبته.</p>"}
                
                <h4 style="font-size:0.85rem; margin-top:10px; color:var(--green); border-top:1px dashed #ccc; padding-top:6px;">سجل البيع والشراء المباشر بين الكسابة:</h4>
                ${p2pLogsHtml}
              </div>
            </details>
          </div>
        </td>
        <td>
          <button type="button" class="btn-delete-farmer-admin" onclick="deleteFarmerAdmin('${farmer.cin}', '${farmer.name}')">🗑️ حذف الدوسي</button>
        </td>
      </tr>
    `;
  }).join("");
}

// ================= 7. جرد وتصريح الكساب المؤتمت برقم الحلقة (AUTOMATE BY EAR-TAG INPUT) =================

function fillDeclareTag(tag) {
  document.getElementById("farmerDeclareTagInput").value = tag;
}

// تفعيل إضافة الماشية تلقائياً بعد إدخال الحلقة
function declareAnimalByTag() {
  const tagInput = document.getElementById("farmerDeclareTagInput");
  const tag = tagInput.value.trim();
  
  if (!tag) {
    showToast("يرجى إدخال رقم الحلقة أولاً!");
    return;
  }

  // البحث ف قاعدة البيانات
  const match = state.livestockRegistry.find(item => item.serial.toLowerCase() === tag.toLowerCase());
  
  if (!match) {
    showToast("❌ هاد رقم الحلقة غير مسجل ف قاعدة المنظومة! تأكد من الرقم.");
    return;
  }

  // التحقق إن كانت مسجلة باسم الكساب المتصل
  const currentFarmerName = state.activeUser ? state.activeUser.name : "الحاج الجيلاني";
  if (match.owner.toLowerCase() !== currentFarmerName.toLowerCase()) {
    showToast(`🛑 عفوًا، هاد البهيمة تعود ملكيتها للكساب "${match.owner}" وليس لك!`);
    return;
  }

  // التحقق من المضاربة والبيع المسبق
  if (match.sold) {
    showToast("🛑 هاد الحلقة مبيوعة دابا ف السيستم ومحاصرة ضد المضاربة لمدة 7 أيام!");
    return;
  }

  // تجنب التكرار ف اللائحة الحالية
  const alreadyDeclared = state.declaredFarmerAnimals.some(item => item.serial.toLowerCase() === tag.toLowerCase());
  if (alreadyDeclared) {
    showToast("⚠️ هاد الحلقة مصرح بها ومضافة مسبقاً ف اللائحة!");
    return;
  }

  // الإضافة التلقائية للائحة تصريح اليوم
  state.declaredFarmerAnimals.push({
    serial: match.serial,
    type: match.type,
    breed: match.breed,
    age: match.age,
    health: match.health,
    photo: match.photo,
    price: match.price
  });

  showToast(`🟢 تم التعرف على البهيمة (${tag}) وإضافتها بنجاح وتصنيفها كـ ${match.breed}!`);
  tagInput.value = "";
  renderFarmerDeclaredAnimals();
}

function removeDeclaredAnimal(index) {
  state.declaredFarmerAnimals.splice(index, 1);
  renderFarmerDeclaredAnimals();
  showToast("🗑️ تم سحب البهيمة من لائحة تصريح اليوم.");
}

function updateFarmerAnimalPrice(index, val) {
  const newPrice = parseFloat(val) || 0;
  state.declaredFarmerAnimals[index].price = newPrice;
  
  // تحديث السعر أيضاً ف قاعدة البيانات العامة للمطابقة
  const serial = state.declaredFarmerAnimals[index].serial;
  const match = state.livestockRegistry.find(a => a.serial === serial);
  if (match) {
    match.price = newPrice;
  }

  const anim = state.declaredFarmerAnimals[index];
  const cap = state.caps[anim.type] || 2400;
  const warnSpan = document.getElementById(`price_warn_${index}`);
  
  if (newPrice > cap) {
    warnSpan.classList.remove("hidden");
  } else {
    warnSpan.classList.add("hidden");
  }
}

// رندر قائمة السلع وتحديث المجاميع أوتوماتيكياً فضاء الكساب
function renderFarmerDeclaredAnimals() {
  const tbody = document.getElementById("farmerDeclaredTableBody");
  const totalsBox = document.getElementById("farmerDeclarationTotalsBox");
  if (!tbody) return;

  if (state.declaredFarmerAnimals.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--muted);">لا توجد أي ماشية مضافة لتصريح اليوم. دخل رقم القرطاسة الفوق باش تضاف السلعة تلقائياً.</td></tr>`;
    totalsBox.innerHTML = `<strong>إجمالي الحمولة ف الكاميو: 0 رؤوس</strong>`;
    return;
  }

  const typeMap = { sheep: "حولي", ewe: "نعجة", calf: "عجل", cow: "بكرة" };

  let totalSheep = 0;
  let totalEwe = 0;
  let totalCalf = 0;
  let totalCow = 0;

  tbody.innerHTML = state.declaredFarmerAnimals.map((anim, idx) => {
    if (anim.type === "sheep") totalSheep++;
    else if (anim.type === "ewe") totalEwe++;
    else if (anim.type === "calf") totalCalf++;
    else if (anim.type === "cow") totalCow++;

    const cap = state.caps[anim.type] || 2400;
    const isOverCap = anim.price > cap;

    return `
      <tr>
        <td>
          <img src="${anim.photo}" style="width:45px; height:45px; object-fit:cover; border-radius:8px;">
        </td>
        <td><strong>${anim.serial}</strong></td>
        <td>${typeMap[anim.type] || anim.type}</td>
        <td>${anim.age} | ${anim.breed}</td>
        <td>
          <input type="number" value="${anim.price}" style="width:100px; min-height:36px; padding:2px 8px; border-radius:6px; font-weight:700;" onchange="updateFarmerAnimalPrice(${idx}, this.value)">
          <div id="price_warn_${idx}" class="price-over-warn ${isOverCap ? '' : 'hidden'}" style="color:var(--red); font-size:0.75rem; font-weight:bold; margin-top:4px;">
            ⚠️ الثمن فايت السقف (${cap} درهم)، النقطة غاتطلع حمراء للمواطن.
          </div>
        </td>
        <td><span class="health-micro-badge health-good">${anim.health}</span></td>
        <td>
          <button type="button" class="btn-delete-farmer-admin" style="padding:4px 8px !important;" onclick="removeDeclaredAnimal(${idx})">🗑️ حيد</button>
        </td>
      </tr>
    `;
  }).join("");

  let cargoSummary = `${state.declaredFarmerAnimals.length} رأس | `;
  let sumParts = [];
  if (totalSheep > 0) sumParts.push(`${totalSheep} حوالي`);
  if (totalEwe > 0) sumParts.push(`${totalEwe} نعجات`);
  if (totalCalf > 0) sumParts.push(`${totalCalf} عجول`);
  if (totalCow > 0) sumParts.push(`${totalCow} بكرات`);
  cargoSummary += sumParts.join("، ");

  totalsBox.innerHTML = `
    <strong>📊 المجموع والفرز التلقائي للحمولة الحالية:</strong><br>
    <span style="font-size:1.15rem; color:var(--green);">${cargoSummary}</span>
  `;

  // تحديث قيم الـ Inventory فـ الكساب لتطابق المنظومة الحالية
  const currentFarmer = state.farmersDb.find(f => f.name.toLowerCase() === (state.activeUser ? state.activeUser.name.toLowerCase() : "الحاج الجيلاني"));
  if (currentFarmer) {
    currentFarmer.inventory = {
      sheep: totalSheep,
      ewe: totalEwe,
      calf: totalCalf,
      cow: totalCow
    };
  }
}

// ================= باقي العمليات المنسقة بالمنصة =================

function verifyFarmerPrice(type) {
  // دالة احتياطية متوافقة
}

function applyAdminCaps() {
  state.caps.sheep = parseFloat(document.getElementById("cap_sheep").value) || 2400;
  state.caps.ewe = parseFloat(document.getElementById("cap_ewe").value) || 2000;
  state.caps.calf = parseFloat(document.getElementById("cap_calf").value) || 10000;
  state.caps.cow = parseFloat(document.getElementById("cap_cow").value) || 9000;
  
  if (state.activeRole === "farmer") {
    renderFarmerDeclaredAnimals();
  }
}

// الميكروفون بالدارجة ar-MA والذكاء الاصطناعي التلقائي
const micButton = document.getElementById("farmerMicButton");
if (micButton) {
  micButton.addEventListener("click", () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      state.isListening = !state.isListening;
      simulateSpeechInput();
      return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'ar-MA';
    recognition.interimResults = false;
    
    if (!state.isListening) {
      state.isListening = true;
      micButton.classList.add("listening");
      document.getElementById("farmerMicFeedback").textContent = "كنسمعك دابا... دوي بالدارجة كأنك ف السوق 🎤";
      recognition.start();
    } else {
      state.isListening = false;
      micButton.classList.remove("listening");
      document.getElementById("farmerMicFeedback").textContent = "المايك واجد للاستماع بالدارجة المغربية 🇲🇦";
      recognition.stop();
    }
    
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      document.getElementById("farmerMicFeedback").textContent = `سمعتك قلتي: "${text}"`;
      state.isListening = false;
      micButton.classList.remove("listening");
      parseMoroccanDarijaSpeech(text);
    };
    
    recognition.onerror = () => {
      state.isListening = false;
      micButton.classList.remove("listening");
      document.getElementById("farmerMicFeedback").textContent = "وقع عطب ف المايك، جرب عاود برك";
    };
  });
}

function simulateSpeechInput() {
  const feedback = document.getElementById("farmerMicFeedback");
  if (state.isListening) {
    micButton.classList.add("listening");
    feedback.textContent = "جاري الاستماع للدارجة... قول: عندي حولي باغي نبيعه بـ 2200 درهم";
    
    setTimeout(() => {
      if (state.isListening) {
        const simulatedText = "عندي حولي باغي نبيعه بـ 2200 درهم ورقم الحلقة MA-2026-00981";
        feedback.textContent = `سمعت صوتياً: "${simulatedText}"`;
        parseMoroccanDarijaSpeech(simulatedText);
        state.isListening = false;
        micButton.classList.remove("listening");
      }
    }, 4000);
  } else {
    micButton.classList.remove("listening");
    feedback.textContent = "المايك واجد للاستماع بالدارجة المغربية 🇲🇦";
  }
}

function parseMoroccanDarijaSpeech(speech) {
  let matchedTag = "MA-2026-00981"; // القيمة الافتراضية الذكية للمحاكاة
  let matchedPrice = 2200;
  
  if (speech.includes("981") || speech.includes("00981")) matchedTag = "MA-2026-00981";
  if (speech.includes("443") || speech.includes("55443")) matchedTag = "MA-2026-55443";

  // استخراج الثمن
  const allNumbers = speech.match(/\d+/g);
  if (allNumbers && allNumbers.length > 0) {
    allNumbers.forEach(n => {
      const parsed = parseInt(n);
      if (parsed > 500) matchedPrice = parsed;
    });
  }

  // تعبئة حقل الترقيم وتأكيد التصريح تلقائياً
  document.getElementById("farmerDeclareTagInput").value = matchedTag;
  
  // البحث وتحديث السعر
  const match = state.livestockRegistry.find(a => a.serial === matchedTag);
  if (match) {
    match.price = matchedPrice;
  }

  declareAnimalByTag();
  showToast(`🔊 تم تفعيل التصريح الصوتي للحلقة ${matchedTag} بسعر ${matchedPrice} درهم!`);
}

// توليد PDF عربي متناسق بالرسم الرقمي وتشفير البيانات ف الـ QR كـ JSON
function generatePerfectArabicPDF() {
  const { jsPDF } = window.jspdf;
  if (!jsPDF) {
    showToast("خطأ: مكتبة jsPDF غير متوفرة.");
    return;
  }

  showToast("⏳ جاري توليد ورقة السوق المعتمدة مع الكود QR...");

  const fName = state.activeUser ? state.activeUser.name : "الحاج الجيلاني";
  const cin = state.activeUser ? state.activeUser.id : "G123456";
  
  const pdfDataObj = {
    owner: fName,
    cin: cin,
    animalsList: state.declaredFarmerAnimals
  };

  const qrData = encodeURIComponent(JSON.stringify(pdfDataObj));
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${qrData}`;

  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 1100;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#0f8f5a";
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
  ctx.strokeStyle = "#e8b84f";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

  ctx.fillStyle = "#173027";
  ctx.textAlign = "center";
  ctx.font = "bold 32px Tajawal, sans-serif";
  ctx.fillText("المملكة المغربية", canvas.width / 2, 80);
  ctx.font = "bold 26px Tajawal, sans-serif";
  ctx.fillStyle = "#0f8f5a";
  ctx.fillText("منصة سوق الماشية - ورقة التصريح المعتمدة", canvas.width / 2, 130);

  ctx.strokeStyle = "#173027";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 160);
  ctx.lineTo(canvas.width - 80, 160);
  ctx.stroke();

  ctx.fillStyle = "#173027";
  ctx.textAlign = "right";
  ctx.font = "bold 22px Tajawal, sans-serif";
  
  ctx.fillText(`اسم الكساب الكامل: ${fName}`, canvas.width - 80, 220);
  ctx.fillText(`رقم بطاقة الكساب / CIN: ${cin}`, canvas.width - 80, 260);
  ctx.fillText(`السوق المستهدف: سوق الإقليم لبرشيد المركزي`, canvas.width - 80, 300);
  ctx.fillText(`تاريخ وساعة التصريح: ${new Date().toLocaleString('ar-MA')}`, canvas.width - 80, 340);

  ctx.fillStyle = "#0f8f5a";
  ctx.fillRect(80, 400, canvas.width - 160, 50);

  ctx.fillStyle = "white";
  ctx.font = "bold 20px Tajawal, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("رقم الحلقة والنوع", canvas.width - 180, 432);
  ctx.fillText("السن والسلالة", canvas.width / 2, 432);
  ctx.fillText("الثمن المعتمد", 180, 432);

  const typeMap = { sheep: "حولي", ewe: "نعجة", calf: "عجل", cow: "بكرة" };

  let currentY = 485;
  ctx.fillStyle = "#173027";
  ctx.font = "bold 18px Tajawal, sans-serif";

  state.declaredFarmerAnimals.forEach((item) => {
    ctx.strokeStyle = "#e0e0e0";
    ctx.beginPath();
    ctx.moveTo(80, currentY + 15);
    ctx.lineTo(canvas.width - 80, currentY + 15);
    ctx.stroke();

    ctx.textAlign = "right";
    ctx.fillText(`${item.serial} (${typeMap[item.type] || item.type})`, canvas.width - 100, currentY);
    ctx.textAlign = "center";
    ctx.fillText(`${item.age} | ${item.breed}`, canvas.width / 2, currentY);
    ctx.fillText(`${item.price} درهم`, 180, currentY);

    currentY += 55;
  });

  const qrImage = new Image();
  qrImage.crossOrigin = "Anonymous";
  qrImage.onload = function() {
    ctx.drawImage(qrImage, (canvas.width / 2) - 100, 750, 200, 200);

    ctx.fillStyle = "#547063";
    ctx.font = "italic 16px Tajawal, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("سكان هاد الكود ف باب المراقبة والصنك للموافقة على الدخول والخروج أوتوماتيكياً.", canvas.width / 2, 990);
    ctx.font = "bold 15px Tajawal, sans-serif";
    ctx.fillStyle = "#0f8f5a";
    ctx.fillText("نظام تتبع وجودة الماشية 'منصة سوق الماشية' - ghaltec-agri-platform", canvas.width / 2, 1020);

    const pdf = new jsPDF("p", "mm", "a4");
    const imgData = canvas.toDataURL("image/jpeg", 1.0);
    pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
    pdf.save(`ورقة_سوق_غلتة_${fName}.pdf`);
    
    showToast("✅ تم توليد وحفظ الـ PDF باللغة العربية متناسق 100%!");
  };
  qrImage.src = qrUrl;
}

function adjustCheckpointPhysicalCount(delta) {
  const current = parseInt(document.getElementById("checkpointPhysicalCount").textContent) || 0;
  document.getElementById("checkpointPhysicalCount").textContent = Math.max(0, current + delta);
}

function resolveCheckpointStatus(isApproved) {
  if (!state.scannedFarmer) return;

  const farmerName = state.scannedFarmer.name;
  const declared = state.scannedFarmer.total;
  const physical = parseInt(document.getElementById("checkpointPhysicalCount").textContent) || 0;
  
  const fNotification = document.getElementById("farmerGateNotification");
  const fNotificationText = document.getElementById("farmerGateStatusText");
  const resultBox = document.getElementById("checkpointScannedResult");
  const actionLoop = document.getElementById("checkpointActionLoop");

  const matchFarmer = state.farmersDb.find(f => f.name.toLowerCase() === farmerName.toLowerCase());

  if (isApproved && declared === physical) {
    showToast(`🟢 تم قبول دخول الكساب ${farmerName} وتطابق العدد بنجاح!`);
    
    if (fNotification) {
      fNotification.className = "gate-alert success";
      fNotificationText.innerHTML = `🟢 تم تأكيد دخولك للسوق بـ ${physical} رأس بنجاح من طرف مراقبي الصنك.`;
    }

    if (matchFarmer) {
      matchFarmer.approvedEntries += 1;
    }

    resultBox.className = "scanned-info-card scan-approved";
    resultBox.innerHTML = `<strong>تم قبول الدخول بنجاح! 🟢 دوز الكاميو للموقف.</strong>`;
    
    state.gateInCount += physical;
    document.getElementById("checkpointInHerd").textContent = state.gateInCount;
    updateStatsInDashboard();
  } else {
    showToast(`🔴 تم رفض دخول الكساب ${farmerName}! السلعة غير متطابقة.`);
    
    if (fNotification) {
      fNotification.className = "gate-alert danger";
      fNotificationText.innerHTML = `🔴 تم رفض الدخول! يرجى إعادة التصريح بالعدد الحقيقي (${physical} رأس) وتعديل ورقة السوق.`;
    }

    state.antiFraudLogs.unshift({
      timestamp: "الآن",
      type: "mismatch",
      tag: "MA-2026-TEMP",
      detail: `الكساب ${farmerName} حاول دخول السوق بـ ${physical} رأس، بينما التصريح فيه ${declared} فقط.`
    });
    renderAntiFraudLogs();

    resultBox.className = "scanned-info-card scan-rejected";
    resultBox.innerHTML = `<strong>تم الرفض والمنع! 🔴 يرجى تعديل التصريح وإعادة المحاولة.</strong>`;
  }

  actionLoop.classList.add("hidden");
  state.scannedFarmer = null;
  renderFarmerRegistryTable();
}

function adjustCheckoutRemaining(delta) {
  const current = parseInt(document.getElementById("checkpointRemainingHerd").textContent) || 0;
  const next = Math.max(0, current + delta);
  document.getElementById("checkpointRemainingHerd").textContent = next;
  
  const gateIn = parseInt(document.getElementById("checkpointInHerd").textContent) || 0;
  const sold = Math.max(0, gateIn - next);
  document.getElementById("checkpointSoldHerd").textContent = sold;
}

function submitCheckoutCalculation() {
  const sold = parseInt(document.getElementById("checkpointSoldHerd").textContent) || 0;
  showToast(`🔄 تم حساب الخروج بنجاح! مبيعات السوق الحالية بلغت ${sold} رأس.`);
  state.gateRemainingCount = parseInt(document.getElementById("checkpointRemainingHerd").textContent) || 0;
  updateStatsInDashboard();
}

function executeConsumerPurchase() {
  const tag = document.getElementById("buyerTagInput").value.trim();
  if (!tag) {
    showToast("يرجى كتابة رقم القرطاسة أولاً!");
    return;
  }
  document.getElementById("buyerInfoModal").classList.remove("hidden");
}

function closeBuyerInfoModal() {
  document.getElementById("buyerInfoModal").classList.add("hidden");
}

function submitBuyerPurchase(event) {
  event.preventDefault();
  const tag = document.getElementById("buyerTagInput").value.trim();
  const fullname = document.getElementById("buyerFullname").value.trim();
  const cin = document.getElementById("buyerCin").value.trim();
  const buyerType = document.getElementById("buyer-type").value;
  const phone = document.getElementById("buyerPhone").value.trim();
  
  const match = state.livestockRegistry.find(item => item.serial === tag);
  if (match) {
    match.sold = true;
    match.soldAt = new Date().toISOString();
    match.buyerInfo = { fullname, cin, buyerType, phone };
    
    const fObj = state.farmersDb.find(f => f.name.toLowerCase() === match.owner.toLowerCase());
    if (fObj) fObj.sales += 1;
  } else {
    state.livestockRegistry.push({
      serial: tag,
      owner: "المستهلك النهائي الجديد",
      type: "sheep",
      breed: "سردي",
      age: "ثني",
      health: "سليمة",
      notes: "عملية شراء مباشر.",
      photo: "https://images.unsplash.com/photo-1484557985045-def2550a47f9?auto=format&fit=crop&q=80&w=300",
      price: 2350,
      sold: true,
      soldAt: new Date().toISOString(),
      buyerInfo: { fullname, cin, buyerType, phone }
    });
  }

  closeBuyerInfoModal();
  showToast(`🤝 مبروك العيد يا ${fullname}! تم تأكيد الشراء بنجاح وحظر رقم القرطاسة لـ 7 أيام ضد الشناقة.`);
  
  // إعادة تعيين الاستمارة
  document.getElementById("buyer-info-form").reset();
  
  updateStatsInDashboard();
  renderFarmerRegistryTable();
  searchEarTagAsBuyer();
}

function openP2pModal() {
  document.getElementById("p2pModal").classList.remove("hidden");
}

function closeP2pModal() {
  document.getElementById("p2pModal").classList.add("hidden");
}

// تنفيذ نقل ملكية P2P مع التوثيق الكامل للسجلات الإدارية (TRACK P2P FARMER-TO-FARMER SALES)
function handleP2pTrade(event) {
  event.preventDefault();
  const tag = document.getElementById("p2pTagInput").value.trim();
  const price = parseFloat(document.getElementById("p2pPriceInput").value) || 0;
  const buyerName = state.activeUser ? state.activeUser.name : "الحاج الجيلاني";

  const existing = state.livestockRegistry.find(item => item.serial.toLowerCase() === tag.toLowerCase());
  
  if (existing && existing.sold) {
    showToast("🛑 هاد الحلقة مبيوعة دابا ف السيستم ومحاصرة ضد المضاربة!");
    closeP2pModal();
    return;
  }

  let originalOwner = "الكساب المجهول";
  if (existing) {
    originalOwner = existing.owner;
    existing.owner = buyerName;
    existing.price = price;
  } else {
    state.livestockRegistry.push({
      serial: tag,
      owner: buyerName,
      type: "sheep",
      breed: "سردي",
      age: "ثني",
      health: "سليمة",
      notes: "تحويل P2P مباشر.",
      photo: "https://images.unsplash.com/photo-1524024414300-1fa15447e505?auto=format&fit=crop&q=80&w=300",
      price: price,
      sold: false,
      soldAt: null
    });
  }

  // توثيق المعاملة ف سجل المديرية P2P
  state.p2pTransactionLog.unshift({
    serial: tag,
    from: originalOwner,
    to: buyerName,
    date: new Date().toLocaleString('ar-MA'),
    price: price
  });

  showToast(`🤝 تم تحويل الملكية بنجاح! رقم الحلقة ${tag} رجع مسجل باسمك: ${buyerName}`);
  closeP2pModal();
  
  // إعادة رندر القائمة الحالية للفلاح المتصل
  state.declaredFarmerAnimals = state.livestockRegistry.filter(item => item.owner.toLowerCase() === buyerName.toLowerCase());
  renderFarmerDeclaredAnimals();
  
  updateStatsInDashboard();
  renderFarmerRegistryTable();
}

// سماع المعلومات بالصوت للعموم (Moroccan Darija Audio Guide with Web Speech API)
function playBuyerTextToSpeech() {
  const tag = document.getElementById("buyerTagInput").value.trim();
  const match = state.livestockRegistry.find(item => item.serial === tag);
  
  let text = "هاد البهيمة غير مسجلة حالياً ف النظام الوطني.";
  if (match) {
    const cap = state.caps[match.type] || 2400;
    const isLegal = match.price <= cap ? "قانوني ومزيان" : "فايت سقف الوزارة، رد البال";
    const typeLabel = match.type === "sheep" ? "الحولي" : (match.type === "ewe" ? "النعجة" : "العجل");
    text = `هاد ${typeLabel} السن ديالو ${match.age} وسلالتو ${match.breed}، ثمن الكساب هو ${match.price} درهم، والثمن المرجعي لوزارة الفلاحة هو ${cap} درهم. ثمن بهيمتو راه ${isLegal}. الكساب الأصلي هو ${match.owner}.`;
  }
  
  if ('speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-MA'; // قراءة باللهجة العربية المغربية
    window.speechSynthesis.speak(utterance);
    showToast("🔊 جاري قراءة معلومات الحلقة بصوت مسموع بالدارجة...");
  } else {
    showToast("❌ متصفحك لا يدعم قراءة النصوص بالصوت.");
  }
}

function showToast(message) {
  const toast = document.getElementById("toastNotification");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 4500);
}

function renderAntiFraudLogs() {
  const list = document.getElementById("antiFraudLogList");
  if (!list) return;

  list.innerHTML = state.antiFraudLogs.map(log => `
    <div class="log-item ${log.type === 'speculation' ? 'log-danger' : 'log-warning'}">
      <div class="log-meta">
        <span class="log-badge">${log.type === 'speculation' ? 'المضاربة والشناقة 🛑' : 'تجاوز السقف ⚠️'}</span>
        <small>${log.timestamp}</small>
      </div>
      <p>رقم القرطاسة: <strong>${log.tag}</strong></p>\n      <p class="log-details">${log.detail}</p>
    </div>
  `).join("");
}

function updateStatsInDashboard() {
  const total = state.livestockRegistry.length + 1475;
  document.getElementById("statTotalHerd").textContent = `${total} رأس`;
  
  const totalSold = state.livestockRegistry.filter(item => item.sold).length + 41;
  document.getElementById("statSoldToday").textContent = `${totalSold} رأس`;
  
  const totalFarmers = state.farmersDb.length;
  document.getElementById("statTotalFarmers").textContent = `${totalFarmers} كساب قانوني`;
}
