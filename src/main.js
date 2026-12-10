var audioContext = null;
var unlocked = false;
var isPlaying = false;

var nextNoteTime = 0.0;
var scheduleAheadTime = 0.1;
var beatScheduler = null;
var schedulerPulse = 25.0; //ms
var noteLength = 0.05; //s
var tempo = prompt("Bitte tempo eintragen:");
var nextBeat = 1;
var beatsPerBar = 4;
var nextTimeSig = 4;

// First, let's shim the requestAnimationFrame API, with a setTimeout fallback
window.requestAnimFrame = window.requestAnimationFrame;

function nextNote() {
  // Advance current note and time by a 16th note...
  var secondsPerBeat = 60.0 / tempo;    // Notice this picks up the CURRENT 
                                        // tempo value to calculate beat length.
  nextNoteTime += secondsPerBeat;    // Add beat length to last beat time
  nextBeat = (nextBeat % beatsPerBar) + 1;
}

function scheduleBeat( beatNumber, time ) {

    if (beatNumber == beatsPerBar) {
      nextTimeSig = Math.floor(Math.random() * 5) + 2;
      document.getElementById("next").innerText = nextTimeSig;
    }
    // create an oscillator
    var osc = audioContext.createOscillator();
    osc.connect( audioContext.destination );
    osc.frequency.value = 880.0;

    osc.start( time );
    osc.stop( time + noteLength );
}


function maybeSchedule() {
    // while there are notes that will need to play before the next interval, 
    // schedule them and advance the pointer.
    while (nextNoteTime < audioContext.currentTime + scheduleAheadTime ) {
        scheduleBeat( nextBeat, nextNoteTime );
        nextNote();
    }
}

const button = document.querySelector("button");

button.addEventListener("click", play);

function play() {
    if (!audioContext)
        audioContext = new AudioContext();

    if (!unlocked) {
      // play silent buffer to unlock the audio
      var buffer = audioContext.createBuffer(1, 1, 22050);
      var node = audioContext.createBufferSource();
      node.buffer = buffer;
      node.start(0);
      unlocked = true;
    }

    isPlaying = !isPlaying;

    if (isPlaying) { // start playing
        nextNoteTime = audioContext.currentTime;
        beatScheduler.postMessage("start");
        return "stop";
    } else {
        beatScheduler.postMessage("stop");
        return "play";
    }
}

var drawnBeat;
function draw() {
  const didDrawAlready = drawnBeat == nextBeat;
  if (audioContext && !didDrawAlready) {
    console.log(nextBeat);
    const drawSecond = nextBeat == 2;
    const drawLast = nextBeat == 0;
    

    if (nextBeat == 2) {
      // instantly jump to empty, queue animation to next
      document.getElementById("test").style.transitionDuration = `0s`
      document.getElementById("test").style.strokeDashoffset = 0.999;
      document.getElementById("test").getBoundingClientRect();
      beatsPerBar = nextTimeSig;
    }
    const prog = 1 - ((nextBeat - 1) / beatsPerBar);
    const fixedProg = prog == 1 ? 0 : prog;
    console.log(fixedProg);
    document.getElementById("test").style.transitionDuration = `${60.0 / tempo}s`
    document.getElementById("test").style.strokeDashoffset = fixedProg;
    drawnBeat = nextBeat;
  }
  requestAnimFrame(draw);
}

function setup() {
  requestAnimFrame(draw);

  beatScheduler = new Worker(new URL("./beatScheduler.js", import.meta.url));

  beatScheduler.onmessage = function(e) {
    if (e.data == "tick") {
      // console.log("tick!");
      maybeSchedule();
      
    }
    else {
      console.log("message: " + e.data);
    }
  };
  beatScheduler.postMessage({ "interval" : schedulerPulse });
}

window.addEventListener("load", setup );