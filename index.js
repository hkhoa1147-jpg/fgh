document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'clinicCare_appointments_v2';

  // =========================================================
  // 1. QUẢN LÝ LOCALSTORAGE & DỮ LIỆU MẪU BAN ĐẦU
  // =========================================================
  function getTodayString(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr || !dateStr.includes('-')) return dateStr;
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  }

  function generateAppointmentCode(dateStr) {
    const random4Digits = Math.floor(1000 + Math.random() * 9000);
    const [year, month, day] = dateStr.split('-');
    return `CC-${random4Digits}-${day}${month}${year}`;
  }

  // Nạp sẵn 3 lịch hẹn mẫu ở lần mở trang đầu tiên để Giao diện 2 có sẵn dữ liệu kiểm thử
  function initSampleDataIfNeeded() {
    if (localStorage.getItem(STORAGE_KEY) === null) {
      const d1 = getTodayString(1);
      const d2 = getTodayString(3);
      const d3 = getTodayString(2);

      const sampleData = [
        {
          code: generateAppointmentCode(d1),
          fullName: 'Trần Minh Quân',
          phone: '0901234567',
          email: 'quan.tran@gmail.com',
          department: 'Nội',
          date: d1,
          timeSlot: 'Sáng: 08:00 - 11:30',
          symptoms: 'Đau đầu, chóng mặt nhẹ vào buổi sáng.',
          status: 'Chờ xác nhận'
        },
        {
          code: generateAppointmentCode(d2),
          fullName: 'Lê Thị Thu Hà',
          phone: '0987654321',
          email: 'thuha.le@gmail.com',
          department: 'Răng Hàm Mặt',
          date: d2,
          timeSlot: 'Chiều: 13:30 - 17:00',
          symptoms: 'Đau răng khôn hàm dưới bên phải.',
          status: 'Đã xác nhận'
        },
        {
          code: generateAppointmentCode(d3),
          fullName: 'Phạm Hoàng Nam',
          phone: '0912345678',
          email: 'nam.pham@gmail.com',
          department: 'Nhi',
          date: d3,
          timeSlot: 'Sáng: 08:00 - 11:30',
          symptoms: 'Bé sốt nhẹ và ho khan 2 ngày nay.',
          status: 'Chờ xác nhận'
        }
      ];

      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData));
    }
  }

  function getAppointments() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      console.error('Lỗi đọc localStorage:', err);
      return [];
    }
  }

  function saveAppointments(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  initSampleDataIfNeeded();

  // =========================================================
  // 2. CHUYỂN ĐỔI GIỮA GIAO DIỆN 1 & GIAO DIỆN 2
  // =========================================================
  const navButtons = document.querySelectorAll('.nav-btn');
  const sections = document.querySelectorAll('.portal-section');

  function switchPortal(targetId) {
    navButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.target === targetId);
    });

    sections.forEach((sec) => {
      sec.classList.toggle('active', sec.id === targetId);
    });

    if (targetId === 'admin-portal') {
      renderAppointmentsTable();
    }
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchPortal(btn.dataset.target);
    });
  });

  // Hỗ trợ mở thẳng Giao diện 2 nếu URL có #admin-portal
  if (window.location.hash === '#admin-portal') {
    switchPortal('admin-portal');
  }

  // =========================================================
  // 3. GIAO DIỆN 1: VALIDATION & ĐẶT LỊCH KHÁM
  // =========================================================
  const bookingForm = document.getElementById('booking-form');
  const nameInput = document.getElementById('patient-name');
  const phoneInput = document.getElementById('patient-phone');
  const emailInput = document.getElementById('patient-email');
  const deptSelect = document.getElementById('department');
  const dateInput = document.getElementById('appointment-date');
  const slotSelect = document.getElementById('time-slot');
  const symptomsInput = document.getElementById('symptoms');
  const resetBtn = document.getElementById('reset-btn');

  // Không cho chọn ngày trong quá khứ
  dateInput.setAttribute('min', getTodayString(0));

  function setFieldError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message;
    if (message) {
      inputEl.classList.add('invalid');
    } else {
      inputEl.classList.remove('invalid');
    }
  }

  function clearAllErrors() {
    setFieldError(nameInput, 'error-name', '');
    setFieldError(phoneInput, 'error-phone', '');
    setFieldError(emailInput, 'error-email', '');
    setFieldError(deptSelect, 'error-department', '');
    setFieldError(dateInput, 'error-date', '');
    setFieldError(slotSelect, 'error-slot', '');
    setFieldError(symptomsInput, 'error-symptoms', '');
  }

  function validateBookingForm() {
    let isValid = true;
    clearAllErrors();

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput.value.trim();
    const dept = deptSelect.value;
    const dateVal = dateInput.value;
    const slot = slotSelect.value;
    const symptoms = symptomsInput.value.trim();

    if (!name) {
      setFieldError(nameInput, 'error-name', 'Vui lòng nhập họ tên bệnh nhân.');
      isValid = false;
    }

    // Số điện thoại Việt Nam: 10 chữ số, bắt đầu bằng số 0
    const vnPhoneRegex = /^0\d{9}$/;
    if (!phone) {
      setFieldError(phoneInput, 'error-phone', 'Vui lòng nhập số điện thoại.');
      isValid = false;
    } else if (!vnPhoneRegex.test(phone)) {
      setFieldError(phoneInput, 'error-phone', 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0.');
      isValid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setFieldError(emailInput, 'error-email', 'Vui lòng nhập email.');
      isValid = false;
    } else if (!emailRegex.test(email)) {
      setFieldError(emailInput, 'error-email', 'Email không đúng định dạng.');
      isValid = false;
    }

    if (!dept) {
      setFieldError(deptSelect, 'error-department', 'Vui lòng chọn khoa khám.');
      isValid = false;
    }

    const todayStr = getTodayString(0);
    if (!dateVal) {
      setFieldError(dateInput, 'error-date', 'Vui lòng chọn ngày khám.');
      isValid = false;
    } else if (dateVal < todayStr) {
      setFieldError(dateInput, 'error-date', 'Không được chọn ngày khám trong quá khứ.');
      isValid = false;
    }

    if (!slot) {
      setFieldError(slotSelect, 'error-slot', 'Vui lòng chọn khung giờ khám.');
      isValid = false;
    }

    if (!symptoms) {
      setFieldError(symptomsInput, 'error-symptoms', 'Vui lòng nhập triệu chứng bệnh.');
      isValid = false;
    }

    return isValid;
  }

  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateBookingForm()) return;

    const newAppointment = {
      code: generateAppointmentCode(dateInput.value),
      fullName: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
      email: emailInput.value.trim(),
      department: deptSelect.value,
      date: dateInput.value,
      timeSlot: slotSelect.value,
      symptoms: symptomsInput.value.trim(),
      status: 'Chờ xác nhận'
    };

    const appointments = getAppointments();
    appointments.unshift(newAppointment);
    saveAppointments(appointments);

    openSuccessModal(newAppointment);
    bookingForm.reset();
    dateInput.setAttribute('min', getTodayString(0));
  });

  resetBtn.addEventListener('click', clearAllErrors);

  // =========================================================
  // 4. MODAL THÔNG BÁO TÙY CHỈNH
  // =========================================================
  const successModal = document.getElementById('success-modal');
  const modalBookingCode = document.getElementById('modal-booking-code');
  const modalSummary = document.getElementById('modal-summary');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const goAdminBtn = document.getElementById('go-admin-btn');
  const copyCodeBtn = document.getElementById('copy-code-btn');

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function openSuccessModal(item) {
    modalBookingCode.textContent = item.code;
    modalSummary.innerHTML = `
      <div><strong>Bệnh nhân:</strong> ${escapeHTML(item.fullName)}</div>
      <div><strong>Số điện thoại:</strong> ${escapeHTML(item.phone)}</div>
      <div><strong>Khoa khám:</strong> ${escapeHTML(item.department)}</div>
      <div><strong>Ngày giờ khám:</strong> ${formatDisplayDate(item.date)} (${escapeHTML(item.timeSlot)})</div>
      <div><strong>Trạng thái:</strong> ${escapeHTML(item.status)}</div>
    `;
    copyCodeBtn.textContent = 'Sao chép mã';
    successModal.classList.remove('hidden');
  }

  function closeSuccessModal() {
    successModal.classList.add('hidden');
  }

  closeModalBtn.addEventListener('click', closeSuccessModal);

  goAdminBtn.addEventListener('click', () => {
    closeSuccessModal();
    switchPortal('admin-portal');
  });

  successModal.addEventListener('click', (e) => {
    if (e.target === successModal) {
      closeSuccessModal();
    }
  });

  copyCodeBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(modalBookingCode.textContent).then(() => {
      copyCodeBtn.textContent = 'Đã sao chép!';
    });
  });

  // =========================================================
  // 5. GIAO DIỆN 2: TRA CỨU, ĐỔI TRẠNG THÁI & SẮP XẾP
  // =========================================================
  const tbody = document.getElementById('appointment-tbody');
  const emptyState = document.getElementById('empty-state');
  const totalCountEl = document.getElementById('total-count');
  const searchInput = document.getElementById('search-input');
  const sortDateSelect = document.getElementById('sort-date-select');

  function getStatusClass(status) {
    if (status === 'Đã xác nhận') return 'status-confirmed';
    if (status === 'Đã hủy') return 'status-cancelled';
    return 'status-pending';
  }

  function renderAppointmentsTable() {
    let list = getAppointments();
    totalCountEl.textContent = list.length;

    // 1. Tìm kiếm theo Số điện thoại hoặc Mã lịch hẹn
    const keyword = searchInput.value.trim().toLowerCase();
    if (keyword) {
      list = list.filter(
        (item) =>
          item.phone.toLowerCase().includes(keyword) ||
          item.code.toLowerCase().includes(keyword)
      );
    }

    // 2. Sắp xếp theo Ngày khám (Tăng dần / Giảm dần)
    const sortMode = sortDateSelect.value;
    if (sortMode === 'asc') {
      list.sort((a, b) => a.date.localeCompare(b.date));
    } else if (sortMode === 'desc') {
      list.sort((a, b) => b.date.localeCompare(a.date));
    }

    if (list.length === 0) {
      tbody.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');

    tbody.innerHTML = list
      .map(
        (item) => `
        <tr>
          <td><span class="code-badge">${escapeHTML(item.code)}</span></td>
          <td><strong>${escapeHTML(item.fullName)}</strong></td>
          <td>${escapeHTML(item.phone)}</td>
          <td>${escapeHTML(item.department)}</td>
          <td>
            <div><strong>${formatDisplayDate(item.date)}</strong></div>
            <small style="color: #64748b;">${escapeHTML(item.timeSlot)}</small>
          </td>
          <td>
            <select
              class="status-select ${getStatusClass(item.status)}"
              data-code="${escapeHTML(item.code)}"
              aria-label="Thay đổi trạng thái lịch hẹn"
            >
              <option value="Chờ xác nhận" ${item.status === 'Chờ xác nhận' ? 'selected' : ''}>Chờ xác nhận</option>
              <option value="Đã xác nhận" ${item.status === 'Đã xác nhận' ? 'selected' : ''}>Đã xác nhận</option>
              <option value="Đã hủy" ${item.status === 'Đã hủy' ? 'selected' : ''}>Đã hủy</option>
            </select>
          </td>
        </tr>
      `
      )
      .join('');
  }

  // Event Delegation: Lắng nghe thay đổi trạng thái trực tiếp trên bảng & lưu localStorage
  tbody.addEventListener('change', (e) => {
    if (e.target.classList.contains('status-select')) {
      const bookingCode = e.target.dataset.code;
      const newStatus = e.target.value;

      const appointments = getAppointments();
      const found = appointments.find((item) => item.code === bookingCode);
      if (found) {
        found.status = newStatus;
        saveAppointments(appointments);
        renderAppointmentsTable();
      }
    }
  });

  // Tìm kiếm trực tiếp khi gõ
  searchInput.addEventListener('input', renderAppointmentsTable);

  // Sắp xếp ngay khi đổi lựa chọn
  sortDateSelect.addEventListener('change', renderAppointmentsTable);

  // Render bảng ngay khi trang tải xong
  renderAppointmentsTable();
});
