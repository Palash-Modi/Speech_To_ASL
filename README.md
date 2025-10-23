# 🗣️ Real-Time Speech-to-Sign Language Interpreter (3D Avatar)

## 🚀 Project Overview

This project demonstrates a proof-of-concept application for real-time translation of spoken English into American Sign Language (ASL) via an articulated 3D avatar.

It utilizes the browser's **Web Speech API** for voice recognition and **Three.js (WebGL)** for dynamic, frame-by-frame manipulation of the avatar's bone structure to generate signing motions.

### Key Features

* **Real-Time Captioning:** Displays the recognized spoken text instantly.

* **3D FBX Avatar Integration:** Uses a complex, rigged 3D model (`human_model.fbx`) for signing.

* **Pose Fixation:** Contains robust code to correct the initial T-pose and force the avatar into a natural standing posture.

* **ASL Dictionary:** Maps key English words ("HELLO," "THANK YOU," "GOODBYE," etc.) to specific, animated shoulder, elbow, and wrist rotations.

* **Dynamic Animation:** Executes smooth, time-based joint rotations (like the side-to-side wrist wave) for realistic sign delivery.

## 🛠️ Technology Stack

* **Frontend:** HTML5, CSS

* **3D Graphics:** **Three.js** (via CDN)

  * `FBXLoader`: For loading the rigged avatar model.

  * `OrbitControls`: For interactive camera movement.

* **Speech Recognition:** **Web Speech API** (Browser built-in)

* **Model Format:** FBX

## 💻 Deployment and Setup (Vercel / Static Host)

Since this project uses external resources like the `human_model.fbx` file, all files must be accessible relative to the root path of the hosted application.

### Prerequisites

1. **Project Files:** Ensure you have the following files in your repository's root directory:

   * `index.html`

   * `main.js`

   * `human_model.fbx` (The 3D model asset)

2. **Hosting Platform:** A static hosting service (Vercel, Netlify, GitHub Pages, etc.).

### Deployment Steps

1. **Initialize Git:** Push your project files to a GitHub repository.

2. **Deploy:** Connect your repository to your Vercel (or similar) account.

3. **Access:** Once deployed, the application will be live and accessible via the generated public URL.

## ⚙️ Core Configuration

The file `main.js` contains constants tailored specifically to the unique bone structure of the `rp_nathan_animated_003_walking_` model.

### Rigging Constants (Used for Pose Fixation)

| **Constant** | **Value** | **Purpose** | 
| :--- | :--- | :--- | 
| `ARM_DOWN_OFFSET_Y` | `1.57` (90°) | **Fixes T-Pose:** Rotates the upper arm down on the Y-axis. The signs applied are crucial due to the model's inverted rotation. | 
| `ELBOW_BEND_X_READY` | `0.5` | Static X-axis rotation for a slight, natural elbow bend at rest. | 
| `ELBOW_BEND_X_SIGNING` | `1.57` (90°) | Target X-axis rotation for fully bending the elbow forward during signing. | 

### Sign Animation Mapping (Excerpt)

The `SIGN_DICTIONARY` maps recognized words to sets of joint rotations.

| **Word** | **Shoulder Pose** | **Forearm Pose (Elbow Bend)** | **Hand Action** | 
| :--- | :--- | :--- | :--- | 
| **HELLO** | Arm lifted slightly forward. | Forearm bent towards the head (Z-axis bend). | Dynamic wrist swing (Y-axis). | 
| **THANK YOU** | Arm positioned near the chest/face. | Forearm bent to bring the hand to the chin. | Static hand pose (Palm open). | 
| **DEFAULT** | Arms straight down. | Slight natural bend (`ELBOW_BEND_X_READY`). | Hands neutral. | 

## 💡 How to Use

1. Load the application via the public URL.

2. Wait for the model to load and the status to show **"Ready to speak."**

3. Click the **"🎙️ Start Speaking"** button.

4. Say one of the recognized phrases (e.g., "Hello," "Thank you," "Goodbye").

5. The text will appear in the caption box, and the avatar will execute the corresponding sign motion.