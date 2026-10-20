export type Locale = "id" | "en";

export const translations = {
  id: {
    nav: {
      home: "Beranda",
      features: "Fitur",
      howItWorks: "Cara Kerja",
      createTrip: "Buat Trip",
      login: "Masuk",
    },
    hero: {
      headline: "Rencanakan Liburanmu,\nNikmati Setiap Momennya.",
      description:
        "Atur itinerary, checklist barang bawaan, transportasi, dan anggaran liburanmu dalam satu tempat. Lebih terorganisasi sebelum berangkat, lebih tenang saat perjalanan.",
      ctaPrimary: "Mulai Rencanakan Liburan",
      ctaSecondary: "Jelajahi Trip",
    },
    mockup: {
      tripLabel: "Trip",
      tripName: "Bali Escape",
      destination: "Bali, Indonesia",
      dates: "20 – 27 Nov 2026",
      itineraryTitle: "Itinerary Hari Ini",
      itineraryItems: [
        { time: "09:00", activity: "Tiba di Ngurah Rai" },
        { time: "11:00", activity: "Check-in Hotel Seminyak" },
        { time: "14:00", activity: "Pantai Kuta & Sunset" },
      ],
      budgetTitle: "Anggaran",
      budgetUsed: "Rp 3.2jt",
      budgetTotal: "Rp 6jt",
      budgetPercent: 53,
      checklistTitle: "Packing List",
      checklistItems: [
        { label: "Paspor & KTP", done: true },
        { label: "Sunscreen SPF 50", done: true },
        { label: "Baju Renang", done: false },
        { label: "Kamera", done: false },
      ],
    },
    features: {
      title: "Semua Persiapan Liburan,\ndalam Satu Tempat.",
      description:
        "Holidayku membantu kamu mengatur berbagai kebutuhan perjalanan melalui satu platform yang terorganisasi.",
      items: [
        {
          title: "Itinerary Planner",
          description:
            "Susun agenda perjalanan berdasarkan tanggal, waktu, dan aktivitas.",
        },
        {
          title: "Budget Tracker",
          description:
            "Rencanakan anggaran dan pantau pengeluaran selama perjalanan.",
        },
        {
          title: "Packing Checklist",
          description:
            "Pastikan barang-barang penting sudah disiapkan sebelum berangkat.",
        },
        {
          title: "Transport Management",
          description:
            "Catat informasi transportasi untuk perjalanan yang lebih terorganisasi.",
        },
      ],
    },
    howItWorks: {
      title: "Mulai dari Rencana,\nBerakhir dengan Kenangan.",
      steps: [
        {
          step: "01",
          title: "Buat Trip",
          description:
            "Buat perjalanan baru dan tentukan destinasi serta tanggal liburanmu.",
        },
        {
          step: "02",
          title: "Atur Semuanya",
          description:
            "Susun itinerary, checklist, transportasi, dan anggaran dalam satu tempat.",
        },
        {
          step: "03",
          title: "Nikmati Perjalanan",
          description:
            "Gunakan rencana yang telah disusun agar perjalanan lebih terorganisasi.",
        },
      ],
    },
    explore: {
      title: "Punya Kode Perjalanan?",
      description:
        "Masukkan Trip Code untuk melanjutkan ke perjalanan yang sudah kamu miliki.",
      placeholder: "Masukkan Trip Code",
      button: "Jelajahi Trip",
      errorEmpty: "Masukkan Trip Code terlebih dahulu.",
      errorInvalid: "Trip Code tidak ditemukan. Periksa kembali kode kamu.",
      loading: "Mencari...",
      note: "Trip Code biasanya terdiri dari 6–10 karakter dan dibagikan oleh pembuat trip.",
    },
    finalCta: {
      title: "Liburan yang Lebih Terencana\nDimulai di Sini.",
      description:
        "Mulai susun perjalananmu dan simpan semua persiapan dalam satu tempat.",
      button: "Buat Trip Sekarang",
    },
    footer: {
      description:
        "Platform perencanaan perjalanan yang membantu kamu mengatur itinerary, anggaran, dan persiapan liburan dalam satu tempat.",
      links: "Tautan",
      home: "Beranda",
      features: "Fitur",
      howItWorks: "Cara Kerja",
      copyright: "© 2026 Holidayku. Semua hak dilindungi.",
    },
    itinerary: {
      pageTitle: "Itinerary Planner",
      pageSubtitle:
        "Susun jadwal perjalanan harian, waktu aktivitas, dan lokasi destinasi liburanmu.",
      selectTrip: "Pilih Perjalanan",
      selectTripPlaceholder: "-- Pilih Perjalanan --",
      noTripsFound: "Belum Ada Perjalanan",
      noTripsDesc:
        "Kamu belum memiliki perjalanan. Buat perjalanan pertamamu untuk mulai menyusun itinerary!",
      createNewTrip: "Buat Perjalanan Sekarang",
      addAgenda: "Tambah Agenda",
      editAgenda: "Edit Agenda",
      deleteAgenda: "Hapus Agenda",
      formDate: "Tanggal",
      formTime: "Waktu (Opsional)",
      formTimePlaceholder: "Contoh: 09:30",
      formActivity: "Aktivitas",
      formActivityPlaceholder: "Contoh: Check-in Villa & Istirahat",
      formLocation: "Lokasi (Opsional)",
      formLocationPlaceholder: "Contoh: Seminyak, Bali",
      formDescription: "Deskripsi / Catatan (Opsional)",
      formDescriptionPlaceholder: "Contoh: Bawa bukti booking dan kartu identitas",
      save: "Simpan Agenda",
      saving: "Menyimpan...",
      cancel: "Batal",
      deleteConfirmTitle: "Hapus Agenda Perjalanan?",
      deleteConfirmDesc: "Apakah kamu yakin ingin menghapus agenda ini? Tindakan ini tidak dapat dibatalkan.",
      deleteButton: "Ya, Hapus",
      deleting: "Menghapus...",
      emptyDayTitle: "Belum Ada Agenda",
      emptyDayDesc: "Belum ada agenda aktivitas yang dicatat untuk perjalanan ini.",
      loading: "Memuat data itinerary...",
      dayLabel: "Hari",
      allDays: "Semua Hari",
      filterByDay: "Filter Berdasarkan Tanggal",
    },
    transportation: {
      pageTitle: "Transportation Management",
      pageSubtitle:
        "Simpan nomor tiket, jadwal keberangkatan, dan rincian moda transportasi liburanmu.",
      selectTrip: "Pilih Perjalanan",
      noTripsFound: "Belum Ada Perjalanan",
      noTripsDesc:
        "Kamu belum memiliki perjalanan. Buat perjalanan pertamamu untuk mulai mengelola transportasi!",
      createNewTrip: "Buat Perjalanan Sekarang",
      addTransport: "Tambah Transportasi",
      editTransport: "Edit Transportasi",
      deleteTransport: "Hapus Transportasi",
      formType: "Jenis Transportasi",
      formProvider: "Armada / Penyedia / Operator",
      formProviderPlaceholder: "Contoh: Garuda Indonesia — GA 402, KAI Argo Parahyangan",
      formDeparture: "Lokasi Keberangkatan (Asal)",
      formDeparturePlaceholder: "Contoh: Jakarta (CGK) atau Stasiun Gambir",
      formDestination: "Lokasi Tujuan (Tiba)",
      formDestinationPlaceholder: "Contoh: Bali (DPS) atau Stasiun Tugu",
      formDepTime: "Waktu Keberangkatan",
      formArrTime: "Waktu Kedatangan",
      formDescription: "Catatan / Nomor Tiket / Kontak",
      formDescriptionPlaceholder: "Contoh: Terminal 3, Bagasi 20kg, Kode Booking: XYZ123",
      save: "Simpan Transportasi",
      saving: "Menyimpan...",
      cancel: "Batal",
      deleteConfirmTitle: "Hapus Transportasi?",
      deleteConfirmDesc: "Apakah kamu yakin ingin menghapus data transportasi ini? Tindakan ini tidak dapat dibatalkan.",
      deleteButton: "Ya, Hapus",
      deleting: "Menghapus...",
      emptyStateTitle: "Belum Ada Transportasi Tercatat",
      emptyStateDesc:
        "Catat tiket pesawat, kereta api, sewa mobil, atau transportasi lainnya untuk perjalanan ini agar jadwalmu tertata rapi.",
      loading: "Memuat data transportasi...",
      filterAll: "Semua Moda",
      types: {
        flight: "Penerbangan",
        train: "Kereta Api",
        car: "Sewa Mobil",
        bus: "Bus / Shuttle",
        ferry: "Kapal / Ferry",
        other: "Lainnya",
      },
    },
  },
  en: {
    nav: {
      home: "Home",
      features: "Features",
      howItWorks: "How It Works",
      createTrip: "Create a Trip",
      login: "Sign In",
    },
    hero: {
      headline: "Plan Your Trip,\nEnjoy Every Moment.",
      description:
        "Organize your itinerary, packing checklist, transportation, and travel budget in one place. Plan better before you leave and enjoy a more organized journey.",
      ctaPrimary: "Start Planning Your Trip",
      ctaSecondary: "Explore a Trip",
    },
    mockup: {
      tripLabel: "Trip",
      tripName: "Bali Escape",
      destination: "Bali, Indonesia",
      dates: "Nov 20 – 27, 2026",
      itineraryTitle: "Today's Itinerary",
      itineraryItems: [
        { time: "09:00", activity: "Arrive at Ngurah Rai" },
        { time: "11:00", activity: "Check-in Seminyak Hotel" },
        { time: "14:00", activity: "Kuta Beach & Sunset" },
      ],
      budgetTitle: "Budget",
      budgetUsed: "IDR 3.2M",
      budgetTotal: "IDR 6M",
      budgetPercent: 53,
      checklistTitle: "Packing List",
      checklistItems: [
        { label: "Passport & ID", done: true },
        { label: "Sunscreen SPF 50", done: true },
        { label: "Swimsuit", done: false },
        { label: "Camera", done: false },
      ],
    },
    features: {
      title: "Everything You Need\nfor a Better Planned Trip.",
      description:
        "Holidayku helps you manage all your travel needs through one organized platform.",
      items: [
        {
          title: "Itinerary Planner",
          description: "Organize your travel plans by date, time, and activity.",
        },
        {
          title: "Budget Tracker",
          description: "Plan your budget and keep track of travel expenses.",
        },
        {
          title: "Packing Checklist",
          description: "Keep track of the essentials before you leave.",
        },
        {
          title: "Transport Management",
          description: "Keep your transportation details organized in one place.",
        },
      ],
    },
    howItWorks: {
      title: "From Planning to\nUnforgettable Memories.",
      steps: [
        {
          step: "01",
          title: "Create Your Trip",
          description: "Create a trip and set your destination and travel dates.",
        },
        {
          step: "02",
          title: "Organize Everything",
          description:
            "Organize your itinerary, checklist, transportation, and budget in one place.",
        },
        {
          step: "03",
          title: "Enjoy Your Journey",
          description: "Follow your plan and enjoy a more organized journey.",
        },
      ],
    },
    explore: {
      title: "Have a Trip Code?",
      description: "Enter your Trip Code to continue to an existing trip.",
      placeholder: "Enter Trip Code",
      button: "Explore Trip",
      errorEmpty: "Please enter a Trip Code first.",
      errorInvalid: "Trip Code not found. Please check and try again.",
      loading: "Searching...",
      note: "Trip Codes are usually 6–10 characters and shared by the trip creator.",
    },
    finalCta: {
      title: "Your Next Adventure\nStarts with a Plan.",
      description:
        "Start organizing your next trip and keep every detail in one place.",
      button: "Create Your Trip",
    },
    footer: {
      description:
        "A travel planning platform that helps you organize your itinerary, budget, and trip preparations in one place.",
      links: "Links",
      home: "Home",
      features: "Features",
      howItWorks: "How It Works",
      copyright: "© 2026 Holidayku. All rights reserved.",
    },
    itinerary: {
      pageTitle: "Itinerary Planner",
      pageSubtitle:
        "Organize your daily travel schedule, activity times, and destination locations.",
      selectTrip: "Select Trip",
      selectTripPlaceholder: "-- Select a Trip --",
      noTripsFound: "No Trips Found",
      noTripsDesc:
        "You don't have any trips yet. Create your first trip to start organizing your itinerary!",
      createNewTrip: "Create a Trip Now",
      addAgenda: "Add Activity",
      editAgenda: "Edit Activity",
      deleteAgenda: "Delete Activity",
      formDate: "Date",
      formTime: "Time (Optional)",
      formTimePlaceholder: "Example: 09:30",
      formActivity: "Activity",
      formActivityPlaceholder: "Example: Check-in Hotel & Relax",
      formLocation: "Location (Optional)",
      formLocationPlaceholder: "Example: Seminyak, Bali",
      formDescription: "Description / Notes (Optional)",
      formDescriptionPlaceholder: "Example: Bring booking confirmation and ID card",
      save: "Save Activity",
      saving: "Saving...",
      cancel: "Cancel",
      deleteConfirmTitle: "Delete Itinerary Activity?",
      deleteConfirmDesc: "Are you sure you want to delete this activity? This action cannot be undone.",
      deleteButton: "Yes, Delete",
      deleting: "Deleting...",
      emptyDayTitle: "No Activities Yet",
      emptyDayDesc: "There are no activities recorded for this trip yet.",
      loading: "Loading itinerary data...",
      dayLabel: "Day",
      allDays: "All Days",
      filterByDay: "Filter by Date",
    },
    transportation: {
      pageTitle: "Transportation Management",
      pageSubtitle:
        "Save ticket numbers, departure schedules, and transportation details for your holiday.",
      selectTrip: "Select Trip",
      noTripsFound: "No Trips Found",
      noTripsDesc:
        "You don't have any trips yet. Create your first trip to start managing transportation!",
      createNewTrip: "Create a Trip Now",
      addTransport: "Add Transportation",
      editTransport: "Edit Transportation",
      deleteTransport: "Delete Transportation",
      formType: "Transportation Type",
      formProvider: "Fleet / Provider / Operator",
      formProviderPlaceholder: "Example: Garuda Indonesia — GA 402, KAI Argo Parahyangan",
      formDeparture: "Departure Location",
      formDeparturePlaceholder: "Example: Jakarta (CGK) or Gambir Station",
      formDestination: "Destination Location",
      formDestinationPlaceholder: "Example: Bali (DPS) or Tugu Station",
      formDepTime: "Departure Time",
      formArrTime: "Arrival Time",
      formDescription: "Notes / Ticket Number / Contact",
      formDescriptionPlaceholder: "Example: Terminal 3, 20kg Baggage, Booking Code: XYZ123",
      save: "Save Transportation",
      saving: "Saving...",
      cancel: "Cancel",
      deleteConfirmTitle: "Delete Transportation?",
      deleteConfirmDesc: "Are you sure you want to delete this transportation? This action cannot be undone.",
      deleteButton: "Yes, Delete",
      deleting: "Deleting...",
      emptyStateTitle: "No Transportation Recorded Yet",
      emptyStateDesc:
        "Record flights, trains, car rentals, or other transportation for this trip to keep your journey organized.",
      loading: "Loading transportation data...",
      filterAll: "All Modes",
      types: {
        flight: "Flight",
        train: "Train",
        car: "Car Rental",
        bus: "Bus / Shuttle",
        ferry: "Ferry / Ship",
        other: "Other",
      },
    },
  },
} as const;

export type Translations = typeof translations;
