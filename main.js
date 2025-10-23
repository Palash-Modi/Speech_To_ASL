import * as THREE from 'https://esm.sh/three@0.158.0';
import { OrbitControls } from 'https://esm.sh/three@0.158.0/examples/jsm/controls/OrbitControls.js';
import { FBXLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/FBXLoader.js';
// --- CORRECT CDN IMPORTS ---
// FINAL main.js CODE (Y-Axis Wave)
// FINAL main.js CODE (Expanded Dictionary and Corrected Sign Logic)


// --- Global Variables ---
let scene, camera, renderer, controls;
const loadingManager = new THREE.LoadingManager();
const clock = new THREE.Clock();

// Bone References
let rightShoulderBone = null;
let leftShoulderBone = null; 
let rightForearmBone = null; 
let leftForearmBone = null; 
let rightHandBone = null; 

// Speech/Animation Control
let speechRecognition = null;
let currentSignQueue = [];
let signStartTime = 0;
let currentSign = null;

// --- RIGGING CONSTANTS (FINAL POSE DEFINITIONS) ---
const RIGHT_ARM_BONE_NAME = 'rp_nathan_animated_003_walking_upperarm_r'; 
const LEFT_ARM_BONE_NAME = 'rp_nathan_animated_003_walking_upperarm_l'; 
const RIGHT_FOREARM_BONE_NAME = 'rp_nathan_animated_003_walking_lowerarm_r';
const LEFT_FOREARM_BONE_NAME = 'rp_nathan_animated_003_walking_lowerarm_l'; 
const RIGHT_HAND_BONE_NAME = 'rp_nathan_animated_003_walking_hand_r';

// Pose Values
const ARM_DOWN_OFFSET_Y = 1.57; // 90 degrees in radians (T-pose fix)
const ELBOW_BEND_X_READY = 0.5; // Natural 30-degree bend for resting
const ELBOW_BEND_X_SIGNING = 1.57; // FINAL: 90-degree bend for signing
const WRIST_SWING_AMPLITUDE = 0.35; // Final wave swing magnitude


// --- SIGN LANGUAGE DICTIONARY (Updated with correct Z-axis forearm bend) ---
const SIGN_DICTIONARY = {
    "HELLO": {
        duration: 1.5,
        // Shoulder: Arm moves forward (X) and rotates slightly outward (Z)
        shoulder: {x: 0.8, y: -ARM_DOWN_OFFSET_Y, z: -0.2}, 
        // Forearm: Z moves the forearm up/down towards the head
        forearm: {x: 0, y: 0, z: -ELBOW_BEND_X_SIGNING - 0.8},
        hand: {x: 0, y: 0, z: 0} // Wrist swing applied dynamically
    },
    "GOODBYE": {
        duration: 1.5,
        // Shoulder: Less aggressive lift than HELLO
        shoulder: {x: 0.5, y: -ARM_DOWN_OFFSET_Y, z: -0.1},
        // Forearm: Similar Z-axis bend towards the body
        forearm: {x: 0, y: 0, z: -ELBOW_BEND_X_SIGNING - 0.5},
        hand: {x: 0, y: 0, z: 0} // Wrist swing applied dynamically
    },
    "THANK YOU": { // Corrected based on image: Hand on chin, move out.
        duration: 1.5,
        // Shoulder: Position arm near the face
        shoulder: {x: 0.2, y: -ARM_DOWN_OFFSET_Y - 0.1, z: 0.1}, 
        // Forearm: Z-axis bend brings hand towards the chin
        forearm: {x: 0.1, y: -0.1, z: -ELBOW_BEND_X_SIGNING - 1.1}, 
        // Hand: Flat, open palm (no dynamic movement, just pose)
        hand: {x: 0, y: 0.5, z: 0.3} // Static pose on chin
    },
    "PLEASE": { // Hand on chest, rub in circle
        duration: 1.5,
        shoulder: {x: -0.5, y: -ARM_DOWN_OFFSET_Y + 0.1, z: 0.3}, // Arm moved slightly across chest
        forearm: {x: 0.5, y: 0, z: -1.0}, // Forearm bent inward
        hand: {x: 0, y: 0, z: 0} // Dynamic rotation applied here
    },
    "YES": { // Hand taps chin quickly (requires dynamic X/Y/Z hand rotation)
        duration: 1.0,
        shoulder: {x: 0.3, y: -ARM_DOWN_OFFSET_Y, z: 0.1}, // Arm slightly forward
        forearm: {x: 0.2, y: 0, z: -0.5}, // Slight bend, ready near chin
        hand: {x: 0, y: 0, z: 0} // Dynamic tap movement applied here
    },
    "NO": { // Hand formed like a bird beak, taps thumb/fingers together
        duration: 1.0,
        shoulder: {x: 0.3, y: -ARM_DOWN_OFFSET_Y, z: 0.1}, // Arm slightly forward
        forearm: {x: 0.5, y: 0, z: -0.8}, // Forearm bent
        hand: {x: 0, y: 0, z: 0} // Dynamic tapping motion applied here
    },
    "DEFAULT": { // Ready Position (Arms down, slight natural bend)
        duration: 0.5,
        shoulder: {x: 0, y: ARM_DOWN_OFFSET_Y, z: 0}, 
        forearm: {x: ELBOW_BEND_X_READY, y: 0, z: 0},
        hand: {x: 0, y: 0, z: 0}
    }
};


// --- SPEECH RECOGNITION SETUP (omitted for brevity) ---
function setupSpeechRecognition() {
    if (!('webkitSpeechRecognition' in window)) {
        document.getElementById('captions-box').textContent = "Speech Recognition not supported in this browser.";
        document.getElementById('start-btn').disabled = true;
        return;
    }

    speechRecognition = new webkitSpeechRecognition();
    speechRecognition.continuous = true;
    speechRecognition.interimResults = true;
    speechRecognition.lang = 'en-US';

    speechRecognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }
        
        document.getElementById('captions-box').textContent = finalTranscript || interimTranscript;

        if (finalTranscript) {
            processTranscript(finalTranscript);
        }
    };

    speechRecognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        document.getElementById('captions-box').textContent = "Error: " + event.error;
        stopRecognition();
    };

    speechRecognition.onend = () => {
        document.getElementById('captions-box').textContent = "Listening stopped.";
        if (document.getElementById('start-btn')) {
            document.getElementById('start-btn').disabled = false;
            document.getElementById('stop-btn').disabled = true;
        }
    };
}

function startRecognition() {
    if (speechRecognition) {
        try {
            speechRecognition.start();
            document.getElementById('captions-box').textContent = "Listening...";
            document.getElementById('start-btn').disabled = true;
            document.getElementById('stop-btn').disabled = false;
        } catch (e) {
            if (e.name !== 'InvalidStateError') console.error(e);
        }
    }
}

function stopRecognition() {
    if (speechRecognition) {
        speechRecognition.stop();
    }
}


// --- SIGN LANGUAGE ANIMATION LOGIC ---

function processTranscript(transcript) {
    const words = transcript.toUpperCase().split(' ').map(w => w.trim().replace(/[.,!?;]/g, ''));
    
    let signsFound = false;
    
    for (const phrase in SIGN_DICTIONARY) {
        if (transcript.toUpperCase().includes(phrase)) {
             currentSignQueue.push(phrase);
             signsFound = true;
             break; 
        }
    }
    
    if (!signsFound) {
        for (const word of words) {
            if (SIGN_DICTIONARY[word]) {
                currentSignQueue.push(word);
                signsFound = true;
            }
        }
    }

    if (signsFound && currentSignQueue.length === 1) {
        signStartTime = clock.getElapsedTime();
    } else if (!signsFound) {
        currentSignQueue.push("DEFAULT");
    }
}

// Maps rotation based on the time within the current sign
function applySignRotation(signName, timeInSign) {
    const sign = SIGN_DICTIONARY[signName];
    if (!sign || !rightHandBone || !rightForearmBone || !rightShoulderBone) return;

    // --- APPLY FINAL TARGET POSE ---
    // Shoulder (upperarm_r)
    rightShoulderBone.rotation.x = sign.shoulder.x;
    rightShoulderBone.rotation.y = sign.shoulder.y;
    rightShoulderBone.rotation.z = sign.shoulder.z;

    // Forearm (lowerarm_r) - Sets the primary bend for the sign
    rightForearmBone.rotation.x = sign.forearm.x;
    rightForearmBone.rotation.y = sign.forearm.y;
    rightForearmBone.rotation.z = sign.forearm.z;

    // Hand (Static Pose)
    rightHandBone.rotation.x = sign.hand.x;
    rightHandBone.rotation.y = sign.hand.y;
    rightHandBone.rotation.z = sign.hand.z;
}


// --- 3D SCENE SETUP & ANIMATION LOOP ---

function init() {
    // 1. Scene Setup (omitted for brevity)
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa0a0a0);
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.5, 3);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // 2. Lights (omitted for brevity)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0.4);
    scene.add(hemiLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(3, 10, 10);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // 3. Ground Plane
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshPhongMaterial({ color: 0x999999, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // 4. Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1, 0);
    controls.update();
    
    // 5. Load Model
    loadModel('human_model.fbx'); 
    
    // 6. Setup UI and Speech API
    setupSpeechRecognition();
    document.getElementById('start-btn').addEventListener('click', startRecognition);
    document.getElementById('stop-btn').addEventListener('click', stopRecognition);

    window.addEventListener('resize', onWindowResize);
}

function loadModel(url) {
    const loader = new FBXLoader(loadingManager);
    
    loader.load(
        url,
        (fbx) => {
            fbx.traverse((child) => {
                if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
                
                if (child.isBone) {
                    if (child.name === RIGHT_ARM_BONE_NAME) rightShoulderBone = child;
                    if (child.name === LEFT_ARM_BONE_NAME) leftShoulderBone = child;
                    if (child.name === RIGHT_FOREARM_BONE_NAME) rightForearmBone = child;
                    if (child.name === LEFT_FOREARM_BONE_NAME) leftForearmBone = child;
                    if (child.name === RIGHT_HAND_BONE_NAME) rightHandBone = child;
                }
            });

            fbx.scale.setScalar(0.01); 
            fbx.position.y = 0; 
            scene.add(fbx);
            document.getElementById('loading-screen').style.display = 'none';
        },
        (xhr) => {
            const percent = Math.round(xhr.loaded / xhr.total * 100);
            document.getElementById('loading-screen').textContent = `Loading Model... ${percent}%`;
        },
        (error) => {
            console.error('An error occurred loading the FBX model:', error);
            document.getElementById('loading-screen').textContent = 'Error loading model. Check console.';
        }
    );
}

function animate() {
    requestAnimationFrame(animate);

    const currentTime = clock.getElapsedTime(); 
    
    // --- 1. SIGN ANIMATION PIPELINE ---
    if (rightShoulderBone && currentSignQueue.length > 0) {
        
        currentSign = currentSignQueue[0];
        const signDuration = SIGN_DICTIONARY[currentSign]?.duration || 1.0;
        const timeInSign = currentTime - signStartTime;
        
        if (timeInSign < signDuration) {
            // Apply the specific sign pose/animation
            applySignRotation(currentSign, timeInSign);
        } else {
            // Sign finished: Move to the next sign
            currentSignQueue.shift(); 
            signStartTime = currentTime;
            
            if (currentSignQueue.length === 0) {
                currentSign = "DEFAULT"; // Return to resting pose
            } else {
                 currentSign = currentSignQueue[0];
            }
        }
    }


    // --- 2. POSE FIX AND LOCKING ---
    if (rightShoulderBone && leftShoulderBone && rightForearmBone && leftForearmBone && rightHandBone) {
        
        // --- Shoulder Pose Fix (Must run every frame) ---
        // Right Shoulder (Upper Arm): Needs NEGATIVE offset to swing DOWN.
        rightShoulderBone.rotation.y = ARM_DOWN_OFFSET_Y; 
        rightShoulderBone.rotation.x = 0;
        rightShoulderBone.rotation.z = 0;
        
        // Left Shoulder (Upper Arm): Needs POSITIVE offset to swing DOWN.
        leftShoulderBone.rotation.y = ARM_DOWN_OFFSET_Y;
        leftShoulderBone.rotation.x = 0;
        leftShoulderBone.rotation.z = 0;


        // --- Forearm and Hand Locking (Applied when not signing) ---
        if (currentSignQueue.length === 0) {
             // Right Forearm: Natural slight bend (DEFAULT POSE)
             rightForearmBone.rotation.x = ELBOW_BEND_X_READY;
             rightForearmBone.rotation.y = 0;
             rightForearmBone.rotation.z = 0;
             
             // Right Hand: Neutral
             rightHandBone.rotation.x = 0;
             rightHandBone.rotation.y = 0;
             rightHandBone.rotation.z = 0;

             // Left Forearm (Always natural bend for symmetry)
             leftForearmBone.rotation.x = ELBOW_BEND_X_READY;
             leftForearmBone.rotation.y = 0;
             leftForearmBone.rotation.z = 0;
        } else if (currentSign === "HELLO" || currentSign === "GOODBYE") {
             // --- Apply Dynamic Wrist Wave during the sign ---
             const oscillation = Math.sin(currentTime * 10) * 0.3;
             
             // Apply oscillation to the HAND's Y-axis (Wrist swing)
             rightHandBone.rotation.y = oscillation; 
        }
    }
    
    controls.update();
    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

init();
animate();
