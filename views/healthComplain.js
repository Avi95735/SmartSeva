<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Health Department Complaint Portal</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap" rel="stylesheet">
  <style>
    * {margin: 0; padding: 0; box-sizing: border-box;}
    body {
      font-family: 'Poppins', sans-serif;
      background: linear-gradient(135deg, #c62828, #ef5350);
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      width: 80%;
      background: #fff;
      padding: 30px;
      border-radius: 20px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
      animation: fadeIn 0.8s ease-in-out;
    }
    @keyframes fadeIn {
      from {opacity: 0; transform: translateY(20px);}
      to {opacity: 1; transform: translateY(0);}
    }
    h1 {text-align: center; color: #333; margin-bottom: 20px;}
    .form-group {position: relative; margin-bottom: 20px;}
    label {font-size: 14px; color: #555; font-weight: 600; display: block; margin-bottom: 5px;}
    input[type="text"], textarea {
      width: 100%; padding: 12px 40px 12px 12px;
      border: 2px solid #ddd; border-radius: 10px;
      font-size: 14px; transition: border 0.3s, box-shadow 0.3s;
    }
    input:focus, textarea:focus {border-color: #c62828; box-shadow: 0 0 6px rgba(198,40,40,0.3); outline: none;}
    textarea {resize: none; height: 100px;}
    .mic-icon {
      position: absolute; right: 10px; top: 37px; font-size: 20px; color: #c62828;
      cursor: pointer; transition: transform 0.2s;
    }
    .mic-icon:hover {transform: scale(1.2);}
    .upload-btn {
      display: inline-block; width: 100%; padding: 14px;
      background: #b71c1c; color: white; font-size: 16px; font-weight: 600;
      border: none; border-radius: 12px; cursor: pointer; margin-bottom: 10px; transition: 0.3s;
    }
    .upload-btn:hover {background: #8e0000;}
    .preview {margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;}
    .preview img, .preview video {width: 80px; height: 80px; border-radius: 10px; object-fit: cover; border: 2px solid #ddd;}
    .gps-info {margin-top: 10px; font-size: 14px; color: #333; font-style: italic;}
    .submit-btn {
      width: 100%; padding: 14px; background: #d32f2f;
      border: none; border-radius: 12px; color: white;
      font-size: 16px; font-weight: 600; cursor: pointer; transition: 0.3s;
    }
    .submit-btn:hover {background: #b71c1c; transform: scale(1.02);}
    .success-message {
      display: none; margin-top: 20px; padding: 20px; background: #d4edda;
      border-radius: 12px; color: #155724; text-align: center; font-weight: bold; animation: popIn 0.5s ease-in-out;
    }
    @keyframes popIn {from {transform: scale(0.8); opacity: 0;} to {transform: scale(1); opacity: 1;}}
    .success-message span {color: #28a745; font-weight: 700;}
  </style>
</head>
<body>

  <div class="container">
    <h1>🏥 Health Department Complaint Portal</h1>
    <form id="healthForm">
      
      <div class="form-group">
        <label for="subject">Complaint Subject:</label>
        <input type="text" id="subject" required>
        <span class="mic-icon" onclick="startVoiceInput('subject')">🎤</span>
      </div>

      <div class="form-group">
        <label for="description">Complaint Description:</label>
        <textarea id="description" required></textarea>
        <span class="mic-icon" onclick="startVoiceInput('description')">🎤</span>
      </div>

      <div class="form-group">
        <label>Upload Photo or Video:</label>
        <input type="file" id="media" name="media" accept="image/*,video/*" capture="environment" style="display:none;">
        <button type="button" class="upload-btn" onclick="document.getElementById('media').click()">📷🎥 Capture & Upload</button>
        <div class="preview" id="preview"></div>
      </div>

      <div class="gps-info" id="gpsInfo">📍 Fetching location...</div>

      <button type="submit" class="submit-btn">Submit Complaint</button>
    </form>

    <div class="success-message" id="successMessage">
      ✅ Complaint Submitted Successfully! <br>
      Your Case ID: <span id="caseId"></span> <br>
      Location: <span id="caseLocation"></span>
    </div>
  </div>

  <script>
    let userLocation = null;

    // Fetch location automatically
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          userLocation = {
            lat: pos.coords.latitude.toFixed(5),
            lng: pos.coords.longitude.toFixed(5)
          };
          document.getElementById("gpsInfo").innerText =
            📍 Location Captured: Latitude ${userLocation.lat}, Longitude ${userLocation.lng};
        },
        (err) => {
          document.getElementById("gpsInfo").innerText =
            "⚠ Error fetching location: " + err.message;
        }
      );
    } else {
      document.getElementById("gpsInfo").innerText =
        "❌ Geolocation is not supported by your browser.";
    }

    // Voice input
    function startVoiceInput(fieldId) {
      if (!('webkitSpeechRecognition' in window)) {
        alert("Sorry, your browser doesn't support voice recognition.");
        return;
      }
      const recognition = new webkitSpeechRecognition();
      recognition.lang = "en-IN";
      recognition.start();

      recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        let field = document.getElementById(fieldId);
        if (fieldId === "subject" && !field.value) {
          field.value = transcript.split(" ").slice(0, 5).join(" ");
        } else {
          field.value += " " + transcript;
        }
      };

      recognition.onerror = function() {
        alert("Voice recognition error. Please try again.");
      };
    }

    // Media preview
    document.getElementById("media").addEventListener("change", function(event) {
      const preview = document.getElementById("preview");
      preview.innerHTML = "";
      const file = event.target.files[0];
      if (!file) return;

      if (file.type.startsWith("image/")) {
        const img = document.createElement("img");
        img.src = URL.createObjectURL(file);
        preview.appendChild(img);
      } else if (file.type.startsWith("video/")) {
        const video = document.createElement("video");
        video.src = URL.createObjectURL(file);
        video.controls = true;
        preview.appendChild(video);
      }
    });

    // Handle form submission
    document.getElementById("healthForm").addEventListener("submit", async function(e) {
      e.preventDefault();

      const formData = new FormData();
      formData.append('subject', document.getElementById('subject').value);
      formData.append('description', document.getElementById('description').value);
      formData.append('media', document.getElementById('media').files[0]);
      formData.append('category', 'HLT'); // Hardcoded for Health department

      if (userLocation) {
        formData.append('location', `Lat: ${userLocation.lat}, Lng: ${userLocation.lng}`);
      } else {
        alert("Location is not available. Please enable location services.");
        return;
      }

      try {
        const response = await fetch('/submitComplaint', {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
            const result = await response.json();
            document.getElementById("caseId").innerText = result.caseId;
            document.getElementById("caseLocation").innerText = result.location;
            document.getElementById("successMessage").style.display = "block";
            this.reset();
            document.getElementById("preview").innerHTML = "";
        } else {
            alert('Failed to submit complaint. Please try again.');
        }
      } catch (error) {
        console.error('Submission error:', error);
        alert('An error occurred during submission.');
      }
    });
  </script>
</body>
</html>