document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const startBtn = document.getElementById("startBtn");
  const cameraVideo = document.getElementById("cameraVideo");
  const screenText = document.getElementById("screenText");
  const countdownOverlay = document.getElementById("countdownOverlay");
  const filtersBtn = document.getElementById("filtersBtn");
  const filterPanel = document.getElementById("filterPanel");
  const filterOptions = document.querySelectorAll(".filter-option");
  const flipBtn = document.getElementById("flipBtn");
  const navButtons = document.querySelectorAll(".nav-btn");
  const pages = document.querySelectorAll(".page");
  const galleryContainer = document.getElementById("galleryContainer");
  const galleryControls = document.getElementById("galleryControls");
  const downloadAllBtn = document.getElementById("downloadAllBtn");
  const clearGalleryBtn = document.getElementById("clearGalleryBtn");
  const logoBtn = document.getElementById("logoBtn");

  // State Variables
  let stream = null;
  let started = false;
  let isMirrored = true;
  let currentFacingMode = "user";
  let isPhotoBoothActive = false;
  let capturedPhotos = [];
  let currentFilter = "none";
  let stripDownloadBtn = null; // Reference to strip button

  // ===== CONFETTI FUNCTION =====
  function triggerConfetti() {
    // Add animation class to logo
    logoBtn.classList.add('confetti-active');
    
    // Trigger multiple confetti effects
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#AC3C64', '#DC9CB3', '#DF7DA6', '#FFB6C1', '#FF69B4']
    });

    // Second burst after delay
    setTimeout(() => {
      confetti({
        particleCount: 100,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#AC3C64', '#DC9CB3', '#DF7DA6']
      });
    }, 150);

    // Third burst
    setTimeout(() => {
      confetti({
        particleCount: 100,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#AC3C64', '#DC9CB3', '#DF7DA6']
      });
    }, 300);

    // Remove animation class after animation completes
    setTimeout(() => {
      logoBtn.classList.remove('confetti-active');
    }, 500);
  }

  // ===== LOGO CLICK EVENT =====
  logoBtn.addEventListener("click", (e) => {
    e.preventDefault();
    triggerConfetti();
    
    // Optional: Also navigate to home page (like original functionality)
    const pageId = logoBtn.dataset.page;
    navButtons.forEach(btn => btn.classList.remove("active"));
    const homeNavBtn = document.querySelector('[data-page="home"]');
    if (homeNavBtn) homeNavBtn.classList.add("active");
    
    pages.forEach(page => page.classList.remove("active"));
    document.getElementById("home").classList.add("active");
    
    // Close filter panel if open
    filterPanel.style.display = "none";
  });

  // ===== EXISTING NAVIGATION SYSTEM =====
  navButtons.forEach(button => {
    button.addEventListener("click", () => {
      const pageId = button.dataset.page;
      
      // Update active button
      navButtons.forEach(btn => btn.classList.remove("active"));
      button.classList.add("active");
      
      // Show selected page
      pages.forEach(page => page.classList.remove("active"));
      document.getElementById(pageId).classList.add("active");
      
      // Close filter panel if open
      filterPanel.style.display = "none";
      
      // If gallery page, update gallery display
      if (pageId === "gallery") {
        updateGalleryDisplay();
      }
    });
  });

  // ===== EXISTING CAMERA FUNCTIONS =====
  async function startCamera(facingMode = "user") {
    try {
      // Stop existing stream if any
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: facingMode
        },
        audio: false
      });

      cameraVideo.srcObject = stream;
      await cameraVideo.play();

      cameraVideo.style.display = "block";
      screenText.style.display = "none";
      started = true;
      updateMirror();

    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Camera access blocked or not available.");
      screenText.style.display = "block";
      cameraVideo.style.display = "none";
      started = false;
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
      cameraVideo.style.display = "none";
      screenText.style.display = "block";
      started = false;
    }
  }

  function updateMirror() {
    if (isMirrored && currentFacingMode === "user") {
      cameraVideo.style.transform = "scaleX(-1)";
    } else {
      cameraVideo.style.transform = "none";
    }
  }

  // ===== COUNTDOWN AND PHOTO BOOTH FUNCTIONS =====
  async function startPhotoBooth() {
    if (!started || isPhotoBoothActive) return;
    
    isPhotoBoothActive = true;
    startBtn.disabled = true;
    startBtn.textContent = "Taking Photos...";
    
    // Clear previous photos
    capturedPhotos = [];
    
    // Capture 4 photos with countdown
    for (let i = 0; i < 4; i++) {
      // Show countdown
      for (let j = 3; j > 0; j--) {
        countdownOverlay.style.display = "flex";
        countdownOverlay.textContent = j;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      // Flash effect
      countdownOverlay.style.background = "rgba(255, 255, 255, 0.9)";
      countdownOverlay.textContent = "SMILE!";
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Capture photo
      const photoData = await capturePhoto();
      capturedPhotos.push({
        data: photoData,
        timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
        filter: currentFilter
      });
      
      // Reset overlay
      countdownOverlay.style.background = "rgba(0, 0, 0, 0.7)";
      countdownOverlay.style.display = "none";
      
      // Short pause between photos
      if (i < 3) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    
    // Reset button and state
    startBtn.disabled = false;
    startBtn.textContent = "Start Photo Booth";
    isPhotoBoothActive = false;
    
    // Show gallery page with captured photos
    navButtons.forEach(btn => btn.classList.remove("active"));
    document.querySelector('[data-page="gallery"]').classList.add("active");
    pages.forEach(page => page.classList.remove("active"));
    document.getElementById("gallery").classList.add("active");
    
    updateGalleryDisplay();
  }

  async function capturePhoto() {
    if (!started) return null;
    
    const canvas = document.createElement("canvas");
    const vw = cameraVideo.videoWidth;
    const vh = cameraVideo.videoHeight;
    
    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext("2d");
    
    // Apply mirror correction for front camera
    if (isMirrored && currentFacingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    
    // Apply current filter
    ctx.filter = cameraVideo.style.filter || "none";
    ctx.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
    
    // Return data URL
    return canvas.toDataURL("image/jpeg", 0.95);
  }

  // ===== NEW FUNCTION: CREATE PHOTOBOOTH STRIP =====
  function createPhotoboothStrip() {
    if (capturedPhotos.length === 0) return null;
    
    // Create a canvas for the strip
    const stripCanvas = document.createElement("canvas");
    const ctx = stripCanvas.getContext("2d");
    
    // Load all images first
    const imagePromises = capturedPhotos.map((photo, index) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = photo.data;
      });
    });
    
    return Promise.all(imagePromises).then((images) => {
      // Assume all images have same dimensions (they should)
      const imgWidth = images[0].width;
      const imgHeight = images[0].height;
      
      // Set strip dimensions (vertical stack with spacing)
      const spacing = 20; // Spacing between photos
      const padding = 30; // Padding around the strip
      const stripWidth = imgWidth + (padding * 2);
      const stripHeight = (imgHeight * 4) + (spacing * 3) + (padding * 2);
      
      stripCanvas.width = stripWidth;
      stripCanvas.height = stripHeight;
      
      // Fill background with white
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, stripWidth, stripHeight);
      
      // Add decorative elements
      ctx.fillStyle = "#AC3C64";
      ctx.fillRect(0, 0, stripWidth, 10);
      ctx.fillRect(0, stripHeight - 10, stripWidth, 10);
      
      // Draw each image
      images.forEach((img, index) => {
        const y = padding + (index * (imgHeight + spacing));
        ctx.drawImage(img, padding, y, imgWidth, imgHeight);
        
        // Add timestamp under each photo
        ctx.fillStyle = "#333333";
        ctx.font = "12px 'Poppins', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          capturedPhotos[index].timestamp,
          stripWidth / 2,
          y + imgHeight + 15
        );
      });
      
      // Add title at the top
      ctx.fillStyle = "#AC3C64";
      ctx.font = "bold 20px 'Poppins', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Photo Booth Strip", stripWidth / 2, 25);
      
      return stripCanvas.toDataURL("image/png");
    });
  }

  // ===== UPDATED DOWNLOAD FUNCTIONS =====
  function downloadPhotoboothStrip() {
    if (capturedPhotos.length === 0) return;
    
    createPhotoboothStrip().then((stripDataUrl) => {
      const a = document.createElement("a");
      a.href = stripDataUrl;
      a.download = `photobooth-strip-${new Date().toLocaleDateString().replace(/\//g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  }

  // Keep individual download for each photo
  function downloadPhoto(dataUrl, index) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `photo-booth-${index + 1}-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // Updated download all to create strip instead
  function downloadAllPhotos() {
    if (capturedPhotos.length === 0) return;
    
    if (capturedPhotos.length === 4) {
      // If we have exactly 4 photos (typical photobooth session), create a strip
      downloadPhotoboothStrip();
    } else {
      // If different number of photos, ask user preference
      if (confirm("Download as a photobooth strip? (Click Cancel to download individually)")) {
        downloadPhotoboothStrip();
      } else {
        // Download individually
        capturedPhotos.forEach((photo, index) => {
          setTimeout(() => {
            downloadPhoto(photo.data, index);
          }, index * 300);
        });
      }
    }
  }

  // ===== FUNCTION TO CREATE STYLE FOR STRIP BUTTON =====
  function styleButton(button) {
    // Base styles
    button.style.backgroundColor = "#AC3C64";
    button.style.color = "white";
    button.style.border = "none";
    button.style.padding = "8px 16px";
    button.style.borderRadius = "4px";
    button.style.cursor = "pointer";
    button.style.fontFamily = "'Poppins', sans-serif";
    button.style.fontWeight = "600";
    button.style.fontSize = "14px";
    button.style.transition = "all 0.3s ease";
    button.style.transform = "translateY(0)";
    button.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
    
    // Add hover effect
    button.addEventListener("mouseenter", () => {
      button.style.backgroundColor = "#8B2E4F";
      button.style.transform = "translateY(-3px)";
      button.style.boxShadow = "0 4px 8px rgba(0,0,0,0.2)";
    });
    
    button.addEventListener("mouseleave", () => {
      button.style.backgroundColor = "#AC3C64";
      button.style.transform = "translateY(0)";
      button.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
    });
  }

  // ===== GALLERY FUNCTIONS =====
  function updateGalleryDisplay() {
    if (capturedPhotos.length === 0) {
      galleryContainer.innerHTML = '<p class="empty-gallery">No photos yet. Take some photos using the camera!</p>';
      galleryControls.style.display = "none";
      return;
    }
    
    galleryControls.style.display = "flex";
    galleryControls.style.gap = "10px";
    galleryControls.style.flexWrap = "wrap";
    galleryControls.style.justifyContent = "center";
    galleryControls.style.marginBottom = "20px";
    
    // Remove existing strip button if present
    if (stripDownloadBtn && stripDownloadBtn.parentNode) {
      stripDownloadBtn.parentNode.removeChild(stripDownloadBtn);
    }
    
    // Add strip download button if we have multiple photos
    if (capturedPhotos.length > 1) {
      stripDownloadBtn = document.createElement("button");
      stripDownloadBtn.textContent = "Download as Strip";
      stripDownloadBtn.className = "strip-download-btn";
      
      // Style the button
      styleButton(stripDownloadBtn);
      
      stripDownloadBtn.addEventListener("click", downloadPhotoboothStrip);
      
      // Insert before the existing buttons
      galleryControls.insertBefore(stripDownloadBtn, galleryControls.firstChild);
    }
    
    galleryContainer.innerHTML = "";
    galleryContainer.style.display = "grid";
    galleryContainer.style.gridTemplateColumns = "repeat(auto-fill, minmax(250px, 1fr))";
    galleryContainer.style.gap = "20px";
    galleryContainer.style.padding = "20px";
    
    capturedPhotos.forEach((photo, index) => {
      const photoItem = document.createElement("div");
      photoItem.className = "photo-item";
      
      const img = document.createElement("img");
      img.src = photo.data;
      img.alt = `Photo ${index + 1}`;
      img.loading = "lazy";
      img.style.width = "100%";
      img.style.height = "auto";
      img.style.borderRadius = "4px";
      img.style.display = "block";
      
      const downloadBtn = document.createElement("button");
      downloadBtn.textContent = "Download Single";
      downloadBtn.className = "photo-download-btn";
      
      // Style individual download button
      downloadBtn.style.backgroundColor = "#AC3C64";
      downloadBtn.style.color = "white";
      downloadBtn.style.border = "none";
      downloadBtn.style.padding = "6px 12px";
      downloadBtn.style.borderRadius = "4px";
      downloadBtn.style.cursor = "pointer";
      downloadBtn.style.fontFamily = "'Poppins', sans-serif";
      downloadBtn.style.fontWeight = "600";
      downloadBtn.style.fontSize = "12px";
      downloadBtn.style.marginTop = "8px";
      downloadBtn.style.transition = "all 0.3s ease";
      downloadBtn.style.transform = "translateY(0)";
      downloadBtn.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
      downloadBtn.style.width = "100%";
      
      // Add hover effect for individual button
      downloadBtn.addEventListener("mouseenter", () => {
        downloadBtn.style.backgroundColor = "#8B2E4F";
        downloadBtn.style.transform = "translateY(-2px)";
        downloadBtn.style.boxShadow = "0 4px 8px rgba(0,0,0,0.2)";
      });
      
      downloadBtn.addEventListener("mouseleave", () => {
        downloadBtn.style.backgroundColor = "#AC3C64";
        downloadBtn.style.transform = "translateY(0)";
        downloadBtn.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
      });
      
      downloadBtn.onclick = () => downloadPhoto(photo.data, index);
      
      const infoDiv = document.createElement("div");
      infoDiv.style.padding = "8px 0";
      infoDiv.style.fontSize = "12px";
      infoDiv.style.fontFamily = "'Poppins', sans-serif";
      infoDiv.style.fontWeight = "600";
      infoDiv.style.color = "#333";
      infoDiv.style.textAlign = "center";
      infoDiv.textContent = `Photo ${index + 1} • ${photo.timestamp}`;
      
      photoItem.appendChild(img);
      photoItem.appendChild(infoDiv);
      photoItem.appendChild(downloadBtn);
      
      // Style photo item
      photoItem.style.background = "white";
      photoItem.style.borderRadius = "8px";
      photoItem.style.padding = "12px";
      photoItem.style.boxShadow = "0 2px 8px rgba(0,0,0,0.1)";
      photoItem.style.display = "flex";
      photoItem.style.flexDirection = "column";
      photoItem.style.transition = "transform 0.3s ease, box-shadow 0.3s ease";
      
      // Add hover effect for photo items
      photoItem.addEventListener("mouseenter", () => {
        photoItem.style.transform = "translateY(-4px)";
        photoItem.style.boxShadow = "0 8px 16px rgba(0,0,0,0.15)";
      });
      
      photoItem.addEventListener("mouseleave", () => {
        photoItem.style.transform = "translateY(0)";
        photoItem.style.boxShadow = "0 2px 8px rgba(0,0,0,0.1)";
      });
      
      galleryContainer.appendChild(photoItem);
    });
  }

  function clearGallery() {
    if (confirm("Are you sure you want to clear all photos?")) {
      capturedPhotos = [];
      updateGalleryDisplay();
    }
  }

  // ===== EXISTING EVENT LISTENERS =====
  startBtn.addEventListener("click", startPhotoBooth);

  flipBtn.addEventListener("click", async () => {
    currentFacingMode = currentFacingMode === "user" ? "environment" : "user";
    await startCamera(currentFacingMode);
    isMirrored = currentFacingMode === "user";
    updateMirror();
  });

  // Filter Panel
  filtersBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    filterPanel.style.display = filterPanel.style.display === "block" ? "none" : "block";
  });

  filterOptions.forEach(btn => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      currentFilter = filter;
      cameraVideo.style.filter = filter === "none" ? "none" : filter;
      
      // Update active filter button
      filterOptions.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      filterPanel.style.display = "none";
    });
  });

  // Gallery Controls
  if (downloadAllBtn) {
    downloadAllBtn.addEventListener("click", downloadAllPhotos);
    styleButton(downloadAllBtn);
  }
  
  if (clearGalleryBtn) {
    clearGalleryBtn.addEventListener("click", clearGallery);
    styleButton(clearGalleryBtn);
  }

  // Close filter panel when clicking outside
  document.addEventListener("click", (e) => {
    if (!filterPanel.contains(e.target) && e.target !== filtersBtn) {
      filterPanel.style.display = "none";
    }
  });

  // Initialize
  startCamera();

  // Cleanup
  window.addEventListener("beforeunload", () => {
    stopCamera();
  });
});