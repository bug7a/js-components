/* Bismillah */

/*

MediaView - v27.01

UI COMPONENT
- A player for a video or a sound (audio: 1) of the page or of the computer. Its designs: _designs/video-player.htm and
  _designs/audio-player.htm.
- A video: the line between the picture and the bar is the time line, and nothing stands over the picture while it plays.
  Under the mouse the line shows the picture of that moment. A double-click or its key: the full screen, where the bar
  lies over the film and goes when the mouse rests.
- A sound: its wave is the picture and the time line. The component reads the file for it (a sound of up to 20 minutes, the
  whole file is downloaded once more: showWave: 0 where many players stand on a page); a longer one, or one the browser can
  not read, gets a plain line with its times. A page that knows the levels gives them (waveLevels, onReadWave). In 64 px or
  less a sound is one row: play, the wave, the time.
- 10 seconds back and forward, the volume (a press mutes), the speed from a list, subtitles (the text of an .srt or a .vtt
  file), repeat (a sound). In a narrow player what has no room is in the list of the three dots.
- Keyboard: Space plays and pauses, the arrows 5 seconds, Page Up / Down one minute, Home the start.
- A file that can not play says so; with onOpen it has a button for another program, errorDetailText says why.
- NEEDS comp/context-menu.js, loaded first (the list of the speeds).
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (MediaView.styles).

USAGE:
const player = MediaView({ width: 480, height: 320, mediaFile: "movie.mp4", titleText: "The north slope" });
player.play();
player.pause();
player.seekTo(90);                       // seconds
player.setSubtitles(textOfTheSrtFile);
player.setSpeed(1.5);
player.setVolume(0.5);
player.setMuted(1);
player.setMediaFile("another.mp4");
println(player.media.currentTime);       // the <video> or the <audio> of the browser
MediaView({ audio: 1, height: 220, mediaFile: "song.mp3", titleText: "North Slope", descriptionText: "Poppy Quartet", coverFile: "cover.jpg" });
MediaView({ audio: 1, height: 44, mediaFile: "voice.m4a" }); // one row
MediaView({ audio: 1, mediaFile: "talk.mp3", onReadWave: function (self) { self.setWaveLevels([0.1, 0.5, 0.3]); } });
MediaView({ mediaFile: "movie.mkv", errorDetailText: "MKV", onOpen: function (self) { openInAnotherProgram(self.mediaFile); } });

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const MediaViewDefaults = {
    key: "0", // Your name for this object: read it in a callback (self.key)
    width: "100%",
    height: 320, // A sound in 64 px or less is one row: play, the wave, the time
    mediaFile: "",
    audio: 0, // 1: a sound
    titleText: "", // A sound: over its wave. A video: at the top of the full screen
    descriptionText: "", // A sound: under its title (Ex: who plays, the album)
    coverFile: "", // A sound: the picture beside its title
    showWave: 1, // A sound: 0: a plain time line in place of the wave, and the file is not read for it
    waveLevels: null, // [0...1]: how loud each part of the sound is. null: the component reads the file (up to 20 minutes), or onReadWave gives them
    subtitles: "", // A video: the text of an .srt or a .vtt file
    showSubtitles: 1,
    repeat: 0, // 1: it starts again at its end
    volume: 1, // 0...1
    muted: 0,
    speed: 1, // One of MediaView.SPEEDS, or your own
    locale: "", // How a number is written ("": 1.5×). Ex: "tr-TR": 1,5×
    ariaLabel: "", // "": the titleText
    emptyText: "No media",
    errorText: "Cannot play this format.",
    errorDetailText: "", // A soft line under the error (Ex: "HEVC · 10 bit")
    openText: "Open in another program", // The button under the error (onOpen)
    loadingText: "Loading… {seconds} s",
    playText: "Play",
    pauseText: "Pause",
    againText: "Play again",
    backText: "Back 10 seconds",
    forwardText: "Forward 10 seconds",
    seekText: "Time",
    volumeText: "Volume",
    muteText: "Mute",
    unmuteText: "Turn the sound on",
    speedText: "Speed",
    subtitlesText: "Subtitles",
    repeatText: "Repeat",
    moreText: "More",
    fullscreenText: "Full screen",
    exitFullscreenText: "Leave the full screen",
    onError: function (self) { },
    onOpen: null, // function (self) { }: what the button under the error does. null: no button
    onReadWave: null, // function (self) { }: your page finds the levels of the sound and gives them with setWaveLevels(). null: the component reads the file
    onVolumeChange: function (self) { }, // self.volume, self.muted: the person changed them
    styleName: "light", // "light", "dark", "minimal", "minimalDark" or a name added to MediaView.styles
    style: { // Light style package (default)
        box: { color: "#F6F7F8", round: 8 },
        stage: "#E8EAEC", // Beside a picture that does not fill its room, behind a wave
        ink: "#202020", // What is over: the time line, the wave, the play key
        onInk: "#FFFFFF", // A text on the ink
        wave: Black(0.26), // What is not played yet
        text: Black(0.85),
        soft: Black(0.6),
        line: Black(0.2),
        focus: "#3D7A6B",
        danger: "#B93226",
        hover: Black(0.06), // A key under the mouse
        plate: "#FFFFFF", // A bubble over the time line
        plateLine: Black(0.12),
    },
};

const MediaView = function (params = {}) {

    // Merge style package: params.style > MediaView.styles[styleName] > MediaViewDefaults.style (light)
    basic.applyStylePackage(params, MediaView.styles, MediaViewDefaults);

    // Merge params:
    mergeIntoIfMissing(params, MediaViewDefaults);

    // BOX: Component container
    let box = startObject(params);

    // *** PRIVATE VARIABLES:
    const SIZE = MediaView.SIZE;
    const isAudio = basic.isOn(box.audio);
    const media = document.createElement((isAudio) ? "audio" : "video");
    const keys = {}; // The keys of the bar by their names
    let look = box.style; // The colors now: the package, or the ones over a film (full screen)
    let hasStarted = false;
    let hasFailed = false;
    let isFull = false;
    let isPointerOnBar = false;
    let goal = null; // seconds: where the file is asked to go, until it is there
    let sentGoal = null;
    let heldTime = null; // seconds: where the line of a sound is held (it goes there at the release)
    let pointedTime = null; // seconds: under the mouse
    let isDragging = false;
    let wasPlaying = false; // before the drag of a video
    let hasKeyboard = false; // the time line has the focus of the keyboard
    let wave = { state: "none", levels: [], share: 1 }; // state: "none" (a plain line), "reading", "ready"
    let waveWidth = 0;
    let cues = []; // The subtitles: [{ start, end, text }]
    let menu = null;
    let menuCloseTime = 0;
    let stopWaiting = null;
    let cancelHide = null;
    let glimpse = null; // The small video that shows a moment of the film: { video, wanted, sent }
    let cancelGlimpse = null;
    let loudVolume = 1; // The volume before it was turned down to nothing

    // *** PUBLIC VARIABLES:
    box.media = media; // The <video> or the <audio> of the browser: box.media.currentTime, .duration, .paused...
    // NOTE: Default values are also public variables. (box.mediaFile, box.titleText, box.repeat...)

    // *** PRIVATE FUNCTIONS:

    const hasFile = function () {
        return (!!box.mediaFile && !hasFailed);
    };

    const hasLength = function () {
        return (hasFile() && Number.isFinite(media.duration) && media.duration > 0);
    };

    const lengthNow = function () {
        return (hasLength()) ? media.duration : NaN;
    };

    const shownTime = function () {
        return heldTime ?? goal ?? media.currentTime;
    };

    const shareOf = function (seconds) {
        return (hasLength()) ? basic.clamp(seconds / media.duration, 0, 1) : 0;
    };

    // WHY not media.paused alone: a video stands still while its line is dragged, and its key must not blink
    const isPlaying = function () {
        return (!media.paused || (isDragging && wasPlaying));
    };

    // WHY measured: in full screen the box is as large as the screen, and its own width stays
    const widthNow = function () {
        return box.elem.offsetWidth;
    };

    const heightNow = function () {
        return box.elem.offsetHeight;
    };

    const isRow = function () {
        return (isAudio && heightNow() <= SIZE.ROW_UP_TO);
    };

    const isNarrow = function () {
        return (widthNow() < SIZE.NARROW_UNDER);
    };

    const clock = function (seconds) {
        return MediaView.clock(seconds, lengthNow(), box.locale);
    };

    const speedName = function (speed) {
        return speed.toLocaleString(box.locale || "en-US") + "×";
    };

    // The time again at each picture of the screen, where four times a second are not enough
    const follow = function () {
        const isShort = (hasLength() && media.duration < SIZE.SHORT_SOUND);
        if (!box || media.paused || !(isShort || cues.length)) return;
        paintTime();
        requestAnimationFrame(follow);
    };

    // *** THE PLAYING:

    const fail = function () {
        if (hasFailed) return;
        hasFailed = true;
        endWaiting();
        drawAll();
        box.onError(box);
    };

    const togglePlay = function () {
        if (!hasFile()) return;
        if (media.paused) box.play();
        else box.pause();
    };

    // WHY one question at a time: a drag asks for many places, and a browser that gets them all shows none of them
    const seekTo = function (seconds) {
        if (!hasLength()) return;
        goal = basic.clamp(seconds, 0, media.duration);
        hasStarted = true; // (the large key would cover the picture that is looked for)
        box.startPlate.visible = 0;
        if (!media.seeking) sendGoal();
        paintTime();
    };

    const sendGoal = function () {
        sentGoal = goal;
        media.currentTime = goal;
    };

    const onSeeked = function () {
        if (goal !== null && goal !== sentGoal) return sendGoal();
        goal = null;
        sentGoal = null;
        paintTime();
    };

    const stepTime = function (seconds) {
        seekTo(shownTime() + seconds);
    };

    const setSpeed = function (speed) {
        box.speed = speed;
        // WHY the default rate too: load() of the next file sets playbackRate back to it
        media.defaultPlaybackRate = speed;
        media.playbackRate = speed;
        paintKeys();
    };

    const changeVolume = function (volume, muted) {
        box.volume = basic.clamp(volume, 0, 1);
        box.muted = muted;
        if (box.volume > 0) loudVolume = box.volume;
        media.volume = box.volume;
        media.muted = basic.isOn(muted);
        paintKeys();
        paintVolume();
    };

    const isSilent = function () {
        return (basic.isOn(box.muted) || box.volume === 0);
    };

    const toggleMute = function () {
        if (isSilent()) changeVolume(box.volume || loudVolume, 0);
        else changeVolume(box.volume, 1);
        box.onVolumeChange(box);
    };

    // A wait that is seen: after a second, with the time that passed
    const startWaiting = function () {
        if (stopWaiting || !hasFile()) return;
        const startTime = Date.now();
        stopWaiting = box.every(1000, function () {
            const seconds = Math.round((Date.now() - startTime) / 1000);
            box.lblWaiting.plainText = box.loadingText.replace("{seconds}", seconds);
            box.waitingPlate.visible = 1;
        });
    };

    const endWaiting = function () {
        if (stopWaiting) stopWaiting();
        stopWaiting = null;
        box.waitingPlate.visible = 0;
    };

    const release = function (player) {
        player.pause();
        player.removeAttribute("src");
        player.load();
    };

    // *** THE FULL SCREEN:

    const fullElement = function () {
        return document.fullscreenElement || document.webkitFullscreenElement || null;
    };

    const toggleFullscreen = function () {
        if (isFull) {
            if (document.exitFullscreen) document.exitFullscreen();
            else document.webkitExitFullscreen();
            return;
        }
        // WHY no fail() when it is refused (an iframe without allow="fullscreen"): the video still plays
        if (box.elem.requestFullscreen) box.elem.requestFullscreen().catch(function () { });
        else if (box.elem.webkitRequestFullscreen) box.elem.webkitRequestFullscreen();
        else if (media.webkitEnterFullscreen) media.webkitEnterFullscreen(); // (an iPhone: the player of the system)
    };

    const onFullscreenChange = function () {
        const isNow = (fullElement() === box.elem);
        if (isNow === isFull) return;
        isFull = isNow;
        look = (isFull) ? MediaView.OVER_FILM : box.style;
        closeMenu();
        box.round = (isFull) ? 0 : box.style.box.round;
        drawAll();
        showBar();
    };

    // The bar lies over the film: it goes when the mouse rests, and stays while something is done with it
    const setBarShown = function (isShown) {
        const opacity = (isShown) ? 1 : 0;
        for (const part of [box.bar, box.track, box.shade, box.lblFilm]) part.opacity = opacity;
        box.cursor = (isShown) ? "" : "none";
        media.style.cursor = (isShown) ? "" : "none";
    };

    const showBar = function () {
        if (cancelHide) cancelHide();
        cancelHide = null;
        setBarShown(true);
        if (isFull) cancelHide = box.after(SIZE.BAR_REST, hideBar);
    };

    const hideBar = function () {
        const isInUse = (media.paused || isDragging || isPointerOnBar || (menu && menu.isOpen()));
        if (isFull && !isInUse) setBarShown(false);
    };

    // *** THE LISTS OF THE BAR:

    const closeMenu = function () {
        if (menu) menu.close();
    };

    const openMenu = function (button, label, items, minWidth) {
        // WHY: the press on the key of an open list has just closed it
        if (Date.now() - menuCloseTime < SIZE.CLICK_TIME) return;
        const styleName = (isFull) ? MediaView.darkMenu(box.styleName) : box.styleName;
        menu = ContextMenu({
            items: items,
            minWidth: minWidth,
            ariaLabel: label,
            styleName: (ContextMenu.styles[styleName]) ? styleName : "light",
            onClose: function (self) {
                menuCloseTime = Date.now();
                menu = null;
                if (box) box.after(0, function () { self.remove(); });
                if (box && isFull) showBar();
            },
        });
        box.own(menu);
        menu.openAbove(button);
    };

    const speedItems = function () {
        return MediaView.SPEEDS.map(function (speed) {
            return { text: speedName(speed), checked: Number(speed === box.speed), onClick: function () { setSpeed(speed); } };
        });
    };

    const openSpeeds = function () {
        openMenu(keys.speed, box.speedText, speedItems(), SIZE.SPEEDS_WIDTH);
    };

    // What has no room in a narrow bar
    const openMore = function () {
        const items = [
            { text: box.backText, onClick: function () { stepTime(-SIZE.STEP); } },
            { text: box.forwardText, onClick: function () { stepTime(SIZE.STEP); } },
            "-",
            { text: box.speedText, items: speedItems() },
        ];
        if (cues.length) items.push({ text: box.subtitlesText, checked: Number(basic.isOn(box.showSubtitles)), onClick: toggleSubtitles });
        if (isAudio) items.push({ text: box.repeatText, checked: Number(basic.isOn(box.repeat)), onClick: toggleRepeat });
        openMenu(keys.more, box.moreText, items);
    };

    const toggleRepeat = function () {
        box.setRepeat((basic.isOn(box.repeat)) ? 0 : 1);
    };

    const toggleSubtitles = function () {
        box.showSubtitles = (basic.isOn(box.showSubtitles)) ? 0 : 1;
        paintKeys();
        paintSubtitles();
    };

    // *** THE PICTURE OF A MOMENT (over the time line of a video): a second, small video of the same file

    const showGlimpse = function (seconds) {
        if (cancelGlimpse) cancelGlimpse();
        cancelGlimpse = null;
        if (!glimpse) createGlimpse();
        glimpse.wanted = seconds;
        askGlimpse();
    };

    const createGlimpse = function () {
        const video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        video.tabIndex = -1;
        video.setAttribute("aria-hidden", "true");
        video.style.cssText = "width:100%;height:100%;object-fit:contain;visibility:hidden";
        glimpse = { video: video, wanted: null, sent: null };
        box.glimpseStage.elem.appendChild(video);
        box.glimpseStage.listenTo(video, "loadedmetadata", askGlimpse);
        box.glimpseStage.listenTo(video, "seeked", function () {
            if (!glimpse || glimpse.video !== video) return;
            video.style.visibility = "visible";
            if (glimpse.wanted !== glimpse.sent) askGlimpse();
        });
        video.src = box.mediaFile;
    };

    const askGlimpse = function () {
        const isReady = (glimpse && glimpse.video.readyState > 0 && !glimpse.video.seeking);
        if (!isReady) return;
        glimpse.sent = glimpse.wanted;
        glimpse.video.currentTime = glimpse.wanted;
    };

    // WHY it goes after a while: it holds a decoder of the system, and the next look comes soon or not at all
    const restGlimpse = function () {
        if (!glimpse || cancelGlimpse) return;
        cancelGlimpse = box.after(SIZE.GLIMPSE_REST, removeGlimpse);
    };

    const removeGlimpse = function () {
        if (cancelGlimpse) cancelGlimpse();
        cancelGlimpse = null;
        if (!glimpse) return;
        release(glimpse.video);
        glimpse.video.remove();
        glimpse = null;
    };

    // *** THE WAVE OF A SOUND:

    const readWave = function () {
        const isNeeded = (isAudio && basic.isOn(box.showWave) && wave.state === "none" && !wave.isRefused);
        if (!isNeeded || !hasLength()) return;
        if (box.onReadWave) {
            wave = { state: "reading", levels: [], share: 0 };
            refreshLayout();
            box.onReadWave(box);
            return;
        }
        // WHY a limit: the browser opens the whole sound in the memory
        if (media.duration > SIZE.LONGEST_READ) return;
        wave = { state: "reading", levels: [], share: 0 };
        refreshLayout();
        const file = box.mediaFile;
        MediaView.readLevels(file).then(
            function (levels) { if (box && box.mediaFile === file) box.setWaveLevels(levels); },
            function () { if (box && box.mediaFile === file) box.setWaveLevels(null); },
        );
    };

    // *** THE DRAWING:

    // A film nobody has started yet: the large key stands on its first picture
    const isBeforeStart = function () {
        return (!isAudio && hasFile() && !hasStarted);
    };

    const paintStage = function () {
        box.stage.color = (isFull) ? "#000000" : look.stage;
        box.startPlate.visible = Number(isBeforeStart());
        const problem = (hasFailed) ? box.errorText : box.emptyText;
        const hasProblem = !hasFile();
        box.problem.visible = Number(hasProblem);
        media.style.visibility = (hasProblem) ? "hidden" : "visible";
        if (!hasProblem) return;
        box.lblProblem.plainText = problem;
        box.lblProblem.textColor = (hasFailed && !isRow()) ? look.text : look.soft;
        box.lblProblemDetail.plainText = box.errorDetailText;
        box.lblProblemDetail.visible = Number(hasFailed && !isRow() && !!box.errorDetailText);
        box.btnOpen.visible = Number(hasFailed && !isRow() && !!box.onOpen);
        box.problemIcon.visible = Number(!isRow());
    };

    const setKey = function (name, iconName, label) {
        const button = keys[name];
        if (button.iconName !== iconName) button.text = MediaView.icon(iconName);
        button.iconName = iconName;
        button.aria = { label: label };
    };

    const paintKeys = function () {
        if (isPlaying()) setKey("play", "pause", box.pauseText);
        else if (media.ended) setKey("play", "again", box.againText);
        else setKey("play", "play", box.playText);
        setKey("volume", (isSilent()) ? "muted" : "volume", (isSilent()) ? box.unmuteText : box.muteText);
        setKey("full", (isFull) ? "small" : "full", (isFull) ? box.exitFullscreenText : box.fullscreenText);
        keys.speed.plainText = speedName(box.speed);
        keys.speed.aria = { label: box.speedText + " " + speedName(box.speed) };

        const isOff = !hasFile();
        for (const button of Object.values(keys)) {
            button.textColor = look.text;
            button.opacity = (isOff) ? SIZE.OFF_OPACITY : 1;
            button.cursor = (isOff) ? "default" : "pointer";
            button.aria = { disabled: String(isOff) };
            button.setFocusRing(look.focus);
        }
        keys.play.textColor = look.ink;
        if (box.speed !== 1) keys.speed.textColor = (isFull) ? look.ink : look.focus;
        markKey(keys.subtitles, basic.isOn(box.showSubtitles));
        markKey(keys.repeat, basic.isOn(box.repeat));
    };

    // A key that is on: the ink, and a line under it. WHY a picture of the ground: an icon key holds no other object
    const markKey = function (button, isOn) {
        button.aria = { pressed: String(isOn) };
        button.textColor = (isOn) ? look.ink : look.text;
        button.css = {
            backgroundImage: (isOn) ? "linear-gradient(" + look.ink + "," + look.ink + ")" : "none",
            backgroundSize: "16px 2px",
            backgroundPosition: "center bottom",
            backgroundRepeat: "no-repeat",
        };
    };

    const paintVolume = function () {
        const share = (isSilent()) ? 0 : box.volume;
        const line = box.volumeLine;
        line.rest.color = look.line;
        line.over.color = look.ink;
        line.over.width = SIZE.VOLUME * share;
        line.knob.color = look.ink;
        line.knob.left = SIZE.VOLUME * share - SIZE.VOLUME_KNOB / 2;
        box.volumeTrack.aria = { valuenow: Math.round(share * 100), valuetext: Math.round(share * 100) + "%" };
        box.volumeTrack.setFocusRing(look.focus);
        // (in a narrow bar it opens over the time)
        box.volumeTrack.color = (isNarrow()) ? box.style.box.color : "transparent";
    };

    const paintTime = function () {
        const seconds = shownTime();
        // (the one row of a sound has no bubble: its time says what is under the mouse)
        const rowTime = pointedTime ?? seconds;
        box.lblNow.plainText = clock(seconds);
        box.lblAll.plainText = "/ " + clock(lengthNow());
        box.lblRowTime.plainText = clock(rowTime) + " / " + clock(lengthNow());
        box.track.aria = {
            valuemax: Math.round(lengthNow() || 0),
            valuenow: Math.round(seconds || 0),
            valuetext: clock(seconds) + " / " + clock(lengthNow()),
        };
        if (isWaveShown()) paintWave();
        else paintLine();
        paintBubble();
        paintSubtitles();
    };

    const isWaveShown = function () {
        return (isAudio && wave.state !== "none" && basic.isOn(box.showWave));
    };

    // The time line: what is over, what is loaded, the way to the mouse
    const paintLine = function () {
        const isTall = (hasLength() && (pointedTime !== null || isDragging || hasKeyboard || isAudio));
        const height = (isTall) ? SIZE.LINE_TALL : SIZE.LINE;
        const width = waveWidth;
        const played = width * shareOf(shownTime());
        const line = box.timeLine;
        const pointed = (pointedTime === null || isDragging) ? 0 : width * shareOf(pointedTime);
        line.ground.color = (isFull || isAudio) ? "transparent" : look.box.color;
        line.rest.color = look.line;
        line.loaded.color = look.line;
        line.loaded.width = (isAudio) ? 0 : width * loadedShare();
        line.pointed.color = look.soft;
        line.pointed.width = pointed;
        line.over.color = look.ink;
        line.over.width = played;
        for (const part of [line.ground, line.rest, line.loaded, line.pointed, line.over]) part.height = height;
        line.knob.visible = Number(isTall);
        line.knob.color = look.ink;
        line.knob.left = basic.clamp(played, SIZE.KNOB / 2, width - SIZE.KNOB / 2) - SIZE.KNOB / 2;
        line.knob.top = (height - SIZE.KNOB) / 2;
        const ground = (isFull) ? "#000000" : look.box.color;
        line.knob.boxShadow = (hasKeyboard) ? "0 0 0 2px " + ground + ", 0 0 0 4px " + look.focus : "none";
    };

    // The end of what is loaded around the time that is shown
    const loadedShare = function () {
        const now = media.currentTime;
        for (let index = 0; index < media.buffered.length; index++) {
            const isHere = (media.buffered.start(index) <= now + 1 && media.buffered.end(index) >= now);
            if (isHere) return shareOf(media.buffered.end(index));
        }
        return 0;
    };

    // The wave: the same shape in three colors, each over its own part
    const paintWave = function () {
        const step = SIZE.WAVE_BAR + SIZE.WAVE_GAP;
        const share = shareOf(shownTime());
        const isAtEnd = (share >= 1);
        // (now stands between two bars, never on one)
        const played = (isAtEnd) ? waveWidth : Math.round(waveWidth * share / step) * step;
        const pointed = (pointedTime === null || isDragging) ? played : waveWidth * shareOf(pointedTime);
        const shape = box.waveShape;
        placeWavePart(shape.rest, look.wave, 0, waveWidth);
        placeWavePart(shape.pointed, look.soft, Math.min(played, pointed), Math.max(played, pointed));
        placeWavePart(shape.over, look.ink, 0, played);
        shape.now.color = look.ink;
        shape.now.left = played - 2;
        shape.now.visible = Number(played > 0 && !isAtEnd);
        shape.there.color = look.soft;
        shape.there.left = pointed - 0.5;
        shape.there.visible = Number(pointed !== played);
    };

    const placeWavePart = function (part, color, from, to) {
        part.color = color;
        part.left = from;
        part.width = Math.max(0, to - from);
        part.css = { maskPosition: -from + "px 0", webkitMaskPosition: -from + "px 0" };
    };

    const refreshWave = function () {
        const shape = box.waveShape;
        shape.visible = Number(isWaveShown() && hasFile());
        if (!shape.visible) return;
        const height = shape.height;
        const mask = MediaView.waveMask(wave.levels, wave.share, waveWidth, height);
        const size = waveWidth + "px " + height + "px";
        for (const part of [shape.rest, shape.pointed, shape.over]) {
            part.height = height;
            part.css = { maskImage: mask, webkitMaskImage: mask, maskSize: size, webkitMaskSize: size };
        }
        for (const line of [shape.now, shape.there]) line.height = height + SIZE.WAVE_LINE_OVER * 2;
    };

    // The marks under the line of a sound with no wave
    const refreshRuler = function () {
        for (const mark of box.rulerMarks) mark.remove();
        box.rulerMarks = [];
        const isShown = (isAudio && !isWaveShown() && hasLength() && !isRow());
        if (!isShown) return;
        const step = MediaView.rulerStep(media.duration, waveWidth / SIZE.RULER_MARK);
        createIn(box.timeLine, function () {
            for (let seconds = 0; seconds < media.duration; seconds += step) {
                const left = waveWidth * seconds / media.duration;
                const isCut = (left > waveWidth - SIZE.RULER_MARK / 2);
                if (isCut) break;
                box.rulerMarks.push(Box({ left: left, top: 12, width: 1, height: 6, color: look.soft }));
                box.rulerMarks.push(Label({
                    left: (seconds) ? left - SIZE.RULER_MARK / 2 : 0, top: 22, width: SIZE.RULER_MARK, height: 16,
                    plainText: (seconds) ? MediaView.clock(seconds, media.duration, box.locale) : "0",
                    fontSize: 11, lineHeight: "16px", textColor: look.soft, textAlign: (seconds) ? "center" : "left",
                }));
            }
        });
    };

    // The time of a moment over the line, in a video with its picture
    const paintBubble = function () {
        const seconds = (isDragging) ? shownTime() : pointedTime;
        const isShown = (seconds !== null && hasLength() && !isRow());
        box.bubble.visible = Number(isShown);
        if (!isShown) return restGlimpse();
        const hasPicture = (!isAudio && box.stage.height >= SIZE.GLIMPSE_FROM && !isNarrow());
        box.glimpseStage.visible = Number(hasPicture);
        box.glimpseStage.color = look.stage || "#000000";
        const words = clock(seconds);
        const width = (hasPicture) ? SIZE.GLIMPSE_WIDTH + 8 : words.length * 7 + 18;
        const height = (hasPicture) ? SIZE.GLIMPSE_HEIGHT + 28 : 24;
        box.lblBubble.plainText = words;
        box.lblBubble.textColor = look.text;
        box.lblBubble.top = (hasPicture) ? SIZE.GLIMPSE_HEIGHT + 5 : 2;
        const room = widthNow() - 8;
        const center = box.track.left + waveWidth * shareOf(seconds);
        const over = (isWaveShown()) ? box.track.top - 9 : box.track.top - 4;
        box.bubble.props({
            left: basic.clamp(center - width / 2, 8, Math.max(8, room - width)), top: over - height, width: width, height: height,
            color: look.plate, borderColor: look.plateLine,
        });
        if (hasPicture) showGlimpse(seconds);
    };

    const paintSubtitles = function () {
        const now = media.currentTime;
        // WHY not before the start: in a low player the first words would cover the large key
        const isOn = (cues.length > 0 && basic.isOn(box.showSubtitles) && hasFile() && !isBeforeStart());
        const words = (isOn) ? cues.filter(cue => cue.start <= now && now < cue.end).map(cue => cue.text).join("\n") : "";
        if (words !== box.shownSubtitles) box.lblSubtitles.plainText = words;
        box.shownSubtitles = words;
        box.subtitlePlate.visible = Number(!!words);
    };

    // What depends on the size
    const refreshLayout = function () {
        if (!box) return;
        const width = widthNow();
        const height = heightNow();
        if (!width || !height) return;
        const isOneRow = isRow();
        const side = (isFull) ? SIZE.FULL_SIDE : 0;
        const barTop = (isFull) ? height - SIZE.BAR - SIZE.FULL_BOTTOM : height - SIZE.BAR;
        box.stage.height = (isFull) ? height : Math.max(0, barTop);
        box.stage.visible = Number(!isOneRow || !hasFile());
        if (isOneRow) box.stage.height = height;
        const corner = (isFull) ? 0 : box.style.box.round;
        box.stage.round = (isOneRow) ? corner : [corner, corner, 0, 0];
        box.bar.props({ left: (isFull) ? side - SIZE.BAR_PADDING : 0, top: (isOneRow) ? (height - SIZE.BAR) / 2 : barTop, width: (isFull) ? width - (side - SIZE.BAR_PADDING) * 2 : width });
        box.shade.visible = Number(isFull);
        box.lblFilm.visible = Number(isFull);

        showKeys(isOneRow);
        box.head.visible = 0;
        if (isOneRow) placeRow(width, height);
        else if (isAudio) placeSound(width);
        else placeTrack(side, barTop - ((isFull) ? SIZE.FULL_LINE_OVER : 0), width - side * 2);
        box.subtitlePlate.bottom = SIZE.BAR + ((isFull) ? SIZE.FULL_BOTTOM + SIZE.SUBTITLES_OVER : SIZE.SUBTITLES_OVER);
        box.lblSubtitles.fontSize = (isFull) ? SIZE.FULL_SUBTITLES : SIZE.SUBTITLES;
        // (the knob of a plain line has the ring itself)
        box.track.css = { outlineStyle: (isWaveShown()) ? "" : "none", outlineOffset: SIZE.WAVE_RING + "px" };
        refreshWave();
        refreshRuler();
        paintVolume();
        paintTime();
    };

    const showKeys = function (isOneRow) {
        const isSmall = isNarrow();
        const isFullBar = (!isOneRow && !isSmall);
        keys.back.visible = Number(isFullBar);
        keys.forward.visible = Number(isFullBar);
        keys.speed.visible = Number(isFullBar);
        keys.subtitles.visible = Number(isFullBar && !isAudio && cues.length > 0);
        keys.repeat.visible = Number(isFullBar && isAudio);
        keys.full.visible = Number(!isAudio);
        keys.more.visible = Number(!isOneRow && isSmall);
        box.volumeBox.visible = Number(!isOneRow);
        box.times.visible = Number(!isOneRow && hasFile());
        box.lblAll.visible = Number(!isSmall || isAudio);
        box.lblRowTime.visible = Number(isOneRow && hasFile());
        box.problem.css = { paddingLeft: (isOneRow) ? SIZE.ROW_LEFT + "px" : "0px", alignItems: (isOneRow) ? "flex-start" : "center" };
    };

    // lineTop: where the line begins; its room for the pointer is higher than it
    const placeTrack = function (left, lineTop, width) {
        waveWidth = Math.max(0, Math.round(width));
        box.track.props({ left: left, top: lineTop - SIZE.TRACK_OVER, width: waveWidth, height: SIZE.TRACK });
        box.timeLine.props({ visible: Number(!isWaveShown()), top: SIZE.TRACK_OVER, width: waveWidth });
        for (const part of [box.timeLine.ground, box.timeLine.rest]) part.width = waveWidth;
        box.track.visible = Number(hasFile() || !isAudio);
    };

    // The title of a sound, then its wave as high as there is room, all of it in the middle
    const placeSound = function (width) {
        const room = box.stage.height;
        const waveWide = width - SIZE.SIDE * 2;
        const hasHead = (!!(box.titleText || box.coverFile) && hasFile() && room >= SIZE.HEAD_FROM);
        const taken = (hasHead) ? SIZE.HEAD + SIZE.HEAD_SPACE : 0;
        const edges = (hasHead) ? SIZE.HEAD_EDGES : SIZE.WAVE_EDGES;
        const high = (isWaveShown()) ? basic.clamp(room - taken - edges, SIZE.LOWEST_WAVE, SIZE.HIGHEST_WAVE) : SIZE.RULER;
        const top = Math.max(0, Math.round((room - taken - high) / 2));
        box.head.visible = Number(hasHead);
        box.head.top = top;
        box.cover.visible = Number(!!box.coverFile);
        const textWidth = waveWide - ((box.coverFile) ? SIZE.HEAD + SIZE.HEAD_GAP : 0);
        box.lblTitle.width = textWidth;
        box.lblDescription.width = textWidth;
        placeWave(SIZE.SIDE, top + taken, waveWide, high);
        box.waitingPlate.top = (isWaveShown()) ? top + taken + (high - SIZE.PLATE) / 2 : box.track.top + box.track.height;
    };

    const placeRow = function (width, height) {
        const left = SIZE.ROW_LEFT;
        const timeWidth = box.lblRowTime.elem.offsetWidth || SIZE.ROW_TIME;
        placeWave(left, (height - SIZE.ROW_WAVE) / 2, width - left - timeWidth - SIZE.ROW_TIME_SPACE, SIZE.ROW_WAVE);
    };

    const placeWave = function (left, top, width, height) {
        if (!isWaveShown()) return placeTrack(left, top + ((isRow()) ? height / 2 - 2 : SIZE.RULER_LINE), width);
        waveWidth = Math.max(0, Math.round(width));
        box.track.props({ left: left, top: top, width: waveWidth, height: height, visible: Number(hasFile()) });
        box.timeLine.visible = 0;
        box.waveShape.props({ width: waveWidth, height: height });
    };

    const paintHead = function () {
        box.lblTitle.plainText = box.titleText;
        box.lblTitle.textColor = look.text;
        box.lblDescription.plainText = box.descriptionText;
        box.lblDescription.textColor = look.soft;
        box.lblFilm.plainText = box.titleText;
        if (box.coverFile && box.shownCover !== box.coverFile) box.cover.load(box.coverFile);
        box.shownCover = box.coverFile;
        box.aria = { label: box.ariaLabel || box.titleText || ((isAudio) ? "Audio" : "Video") };
    };

    const drawAll = function () {
        for (const label of [box.lblNow]) label.textColor = look.text;
        for (const label of [box.lblAll, box.lblRowTime]) label.textColor = look.soft;
        box.setFocusRing(look.focus);
        box.track.setFocusRing(look.focus);
        paintHead();
        paintStage();
        paintKeys();
        refreshLayout();
    };

    // *** THE PARTS:

    // A line that is pressed, dragged and read by the keyboard: the time, the volume. line: what its share is measured on.
    // onPoint(share, null: the mouse is gone), onStart(), onDrag(share), onEnd(share)
    const makeTrack = function (track, line, { onPoint, onStart, onDrag, onEnd }) {
        let isHeld = false;
        const shareAt = function (event) {
            const rect = line.elem.getBoundingClientRect();
            return (rect.width) ? basic.clamp((event.clientX - rect.left) / rect.width, 0, 1) : 0;
        };
        track.css = { touchAction: "none" };
        track.on("pointerdown", function (self, event) {
            if (event.button !== 0 || !hasFile()) return;
            isHeld = true;
            try {
                track.elem.setPointerCapture(event.pointerId);
            } catch {
                // (a pointer a test made up)
            }
            onStart();
            onDrag(shareAt(event));
        });
        track.on("pointermove", function (self, event) {
            if (isHeld) onDrag(shareAt(event));
            else if (event.pointerType !== "touch") onPoint(shareAt(event));
        });
        const end = function (self, event) {
            if (!isHeld) return;
            isHeld = false;
            onEnd(shareAt(event));
        };
        track.on("pointerup", end);
        track.on("pointercancel", end);
        track.on("pointerleave", function () { if (!isHeld) onPoint(null); });
    };

    const createKey = function (name, action, width = SIZE.KEY) {
        // LABEL: A key of the bar (its icon is an SVG in the color of the text)
        const button = Label({
            width: width, height: SIZE.KEY_HEIGHT, round: SIZE.KEY_ROUND, color: "transparent", shrink: 0,
            fontSize: 12, bold: 1, textAlign: "center", lineHeight: SIZE.KEY_HEIGHT + "px",
            role: "button", tabIndex: 0, clickable: 1,
        });
        button.onHoverChange(function (self, isOver) { button.color = (isOver && hasFile()) ? look.hover : "transparent"; });
        button.on("click", function () { if (hasFile()) action(); });
        button.on("keydown", function (self, event) { pressWithKey(event, function () { if (hasFile()) action(); }); });
        keys[name] = button;
        return button;
    };

    const pressWithKey = function (event, action) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) action(); // (a held key is one press)
    };

    const createPlate = function () {
        // GROUP: A word on a dark plate over the film
        const plate = HGroup({ left: 0, width: "100%", height: "auto", align: "center center" });
            plate.label = Label({
                width: "auto", height: "auto", color: MediaView.FILM_PLATE, round: 5, padding: [10, 5],
                textColor: "#FFFFFF", fontSize: 13, lineHeight: "1.45", textAlign: "center", css: { whiteSpace: "pre-line", maxWidth: "90%" },
            });
        endGroup();
        plate.visible = 0;
        return plate;
    };

    const createLinePart = function (height) {
        return Box({ left: 0, top: 0, width: 0, height: height });
    };

    const createTimeLine = function () {
        // BOX: The plain time line
        const line = startBox({ left: 0, top: SIZE.TRACK_OVER, width: 0, height: SIZE.LINE_TALL, color: "transparent", clipContent: 0 });
            line.ground = createLinePart(SIZE.LINE);
            line.rest = createLinePart(SIZE.LINE);
            line.loaded = createLinePart(SIZE.LINE);
            line.pointed = createLinePart(SIZE.LINE);
            line.pointed.opacity = 0.5;
            line.over = createLinePart(SIZE.LINE);
            line.knob = Box({ left: 0, top: 0, width: SIZE.KNOB, height: SIZE.KNOB, round: SIZE.KNOB / 2 });
        endBox();
        return line;
    };

    const createWave = function () {
        // BOX: The wave of a sound
        const shape = startBox({ left: 0, top: 0, width: 0, height: 0, color: "transparent", clipContent: 0 });
            shape.rest = createLinePart(0);
            shape.pointed = createLinePart(0);
            shape.over = createLinePart(0);
            for (const part of [shape.rest, shape.pointed, shape.over]) part.css = { maskRepeat: "no-repeat", webkitMaskRepeat: "no-repeat" };
            shape.there = Box({ left: 0, top: -SIZE.WAVE_LINE_OVER, width: 1, height: 0 });
            shape.now = Box({ left: 0, top: -SIZE.WAVE_LINE_OVER, width: 2, height: 0, round: 1 });
        endBox();
        return shape;
    };

    const createVolume = function () {
        // BOX: The volume key and its line, which opens to the left, where nothing stands
        box.volumeBox = startBox({ width: SIZE.KEY, height: SIZE.KEY_HEIGHT, color: "transparent", clipContent: 0, clickable: 1, position: "relative", shrink: 0 });
            box.volumeTrack = startBox({ left: -SIZE.VOLUME - 16, top: 0, width: SIZE.VOLUME + 16, height: SIZE.KEY_HEIGHT, color: "transparent", round: SIZE.KEY_ROUND, opacity: 0 });
                box.volumeTrack.props({ role: "slider", tabIndex: 0, aria: { label: box.volumeText, valuemin: 0, valuemax: 100 } });
                box.volumeLine = startBox({ left: 8, top: SIZE.KEY_HEIGHT / 2 - 1, width: SIZE.VOLUME, height: 2, color: "transparent", clipContent: 0 });
                    box.volumeLine.rest = Box({ left: 0, top: 0, width: SIZE.VOLUME, height: 2 });
                    box.volumeLine.over = Box({ left: 0, top: 0, width: 0, height: 2 });
                    box.volumeLine.knob = Box({ left: 0, top: 1 - SIZE.VOLUME_KNOB / 2, width: SIZE.VOLUME_KNOB, height: SIZE.VOLUME_KNOB, round: SIZE.VOLUME_KNOB / 2 });
                endBox();
            endBox();
            createKey("volume", toggleMute).props({ left: 0, top: 0 });
        endBox();

        let isOver = false;
        let isHeld = false;
        let hasFocus = false;
        const showLine = function () {
            const isShown = ((isOver || isHeld || hasFocus) && hasFile());
            box.volumeTrack.opacity = Number(isShown);
            box.volumeTrack.clickable = Number(isShown);
        };
        const setLoudness = function (share) {
            changeVolume(share, 0);
            box.onVolumeChange(box);
        };
        box.volumeBox.onHoverChange(function (self, isMouseOver) {
            isOver = isMouseOver;
            showLine();
        });
        box.volumeTrack.on("focus", function () {
            hasFocus = true;
            showLine();
        });
        box.volumeTrack.on("blur", function () {
            hasFocus = false;
            showLine();
        });
        makeTrack(box.volumeTrack, box.volumeLine, {
            onPoint: function () { },
            onStart: function () { isHeld = true; },
            onDrag: setLoudness,
            onEnd: function () {
                isHeld = false;
                showLine();
            },
        });
        box.volumeTrack.on("keydown", function (self, event) {
            const steps = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };
            if (!steps[event.key] || !hasFile()) return;
            event.preventDefault();
            event.stopPropagation();
            setLoudness((isSilent()) ? Math.max(0, steps[event.key] * SIZE.VOLUME_STEP) : box.volume + steps[event.key] * SIZE.VOLUME_STEP);
        });
    };

    // *** PUBLIC FUNCTIONS:

    box.play = function () {
        if (!hasFile()) return;
        media.play().catch(function (error) {
            // (a pause before it began, or a browser that waits for a press of the person: the file is good)
            const isNoFault = (error.name === "AbortError" || error.name === "NotAllowedError");
            if (box && !isNoFault && !media.error) fail();
        });
    };

    box.pause = function () {
        media.pause();
    };

    box.seekTo = function (seconds) {
        seekTo(seconds);
    };
    // USAGE: player.seekTo(90)

    const openFile = function (file) {
        closeMenu();
        endWaiting();
        removeGlimpse();
        release(media);
        box.mediaFile = file;
        hasStarted = false;
        hasFailed = false;
        goal = null;
        sentGoal = null;
        heldTime = null;
        pointedTime = null;
        if (file) media.src = file;
        drawAll();
    };

    // The speed, the volume and the repeat stay; the wave and the subtitles were the ones of the file before.
    box.setMediaFile = function (file) {
        box.waveLevels = null;
        wave = { state: "none", levels: [], share: 1 };
        cues = [];
        box.subtitles = "";
        openFile(file);
    };

    // levels: [0...1] in the order of the time (null: a plain line). readShare: how much of the sound they are (0.3: the
    // rest is still read, its part is dots)
    box.setWaveLevels = function (levels, readShare = 1) {
        box.waveLevels = levels;
        wave = (levels) ? { state: "ready", levels: levels, share: readShare } : { state: "none", levels: [], share: 1, isRefused: true };
        refreshLayout();
    };
    // USAGE: player.setWaveLevels([0.1, 0.4, 0.9], 0.5)

    box.setSubtitles = function (text) {
        box.subtitles = text;
        cues = (text) ? MediaView.readSubtitles(text) : [];
        paintKeys();
        refreshLayout();
        follow();
    };

    box.setTitleText = function (text) {
        box.titleText = text;
        drawAll();
    };

    box.setDescriptionText = function (text) {
        box.descriptionText = text;
        drawAll();
    };

    box.setCoverFile = function (file) {
        box.coverFile = file;
        drawAll();
    };

    box.setErrorDetailText = function (text) {
        box.errorDetailText = text;
        paintStage();
    };

    box.setRepeat = function (repeat) {
        box.repeat = repeat;
        media.loop = basic.isOn(repeat);
        paintKeys();
    };

    box.setSpeed = function (speed) {
        setSpeed(speed);
    };

    // (onVolumeChange is not called)
    box.setVolume = function (volume) {
        changeVolume(volume, box.muted);
    };

    box.setMuted = function (muted) {
        changeVolume(box.volume, muted);
    };

    // WHY: a detached audio element continues playing until it is explicitly stopped.
    const superRemove = box.remove;
    box.superRemove = superRemove;
    box.remove = function () {
        if (!box) return;
        closeMenu();
        removeGlimpse();
        release(media);
        superRemove.call(box);
        box = null;
    };

    // *** OBJECT VIEW:
    // WHY isolation: the layers of the player are its own, they never stand over an object of the page
    box.props({ ...box.style.box, clickable: 1, tabIndex: -1, role: "group", clipContent: 0, css: { isolation: "isolate" } });

    // BOX: The stage: the picture of a video, the title of a sound
    box.stage = startBox({ left: 0, top: 0, width: "100%", height: "calc(100% - " + SIZE.BAR + "px)" });
        media.playsInline = true;
        media.preload = "metadata";
        if (!isAudio) media.style.cssText = "width:100%;height:100%;object-fit:contain;pointer-events:auto";
        box.stage.elem.appendChild(media);

        // BOX: The large key of a film that did not begin. WHY only then: over a paused film it would cover what is looked at
        box.startPlate = HGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "center center" });
            Label({
                width: SIZE.START, height: SIZE.START, round: SIZE.START / 2, color: MediaView.FILM_PLATE, textColor: "#FFFFFF",
                text: MediaView.icon("play", 26, "15px 15px 15px 16px"),
            });
        endGroup();

        // GROUP: The title of a sound
        box.head = HGroup({ left: SIZE.SIDE, top: 0, width: "auto", height: SIZE.HEAD, align: "left center", gap: SIZE.HEAD_GAP });
            box.cover = Icon({ width: SIZE.HEAD, height: SIZE.HEAD, round: 4, shrink: 0, imageFit: "cover" });
            box.cover.elem.alt = "";
            VGroup({ hug: 1, align: "left top", gap: 1 });
                box.lblTitle = Label({ height: "auto", fontSize: 15, bold: 1, lineHeight: "21px", ellipsis: 1 });
                box.lblDescription = Label({ height: "auto", fontSize: 12, lineHeight: "18px", ellipsis: 1 });
            endGroup();
        endGroup();

        // GROUP: Why there is nothing to see or to hear
        box.problem = VGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "center center", gap: 6 });
            box.problemIcon = Label({ width: 32, height: 32, textColor: box.style.soft, text: MediaView.icon((isAudio) ? "sound" : "film", 32, "0") });
            box.lblProblem = Label({ width: "auto", height: "auto", fontSize: 14, lineHeight: "20px", textAlign: "center", css: { maxWidth: "90%" } });
            box.lblProblemDetail = Label({ width: "auto", height: "auto", fontSize: 12, lineHeight: "18px", textColor: box.style.soft, textAlign: "center", css: { maxWidth: "90%" } });
            box.btnOpen = Label({
                width: "auto", height: "auto", plainText: box.openText, color: box.style.ink, textColor: box.style.onInk, round: SIZE.KEY_ROUND, padding: [12, 5],
                fontSize: 13, bold: 1, lineHeight: "18px", role: "button", tabIndex: 0, clickable: 1, cursor: "pointer", css: { marginTop: "6px" },
            });
        endGroup();
    endBox();

    // LABEL: The name of the film, at the top of the full screen
    box.shade = Box({ left: 0, top: 0, width: "100%", height: "100%", css: { background: MediaView.FILM_SHADE } });
    box.lblFilm = Label({ left: SIZE.FULL_SIDE, top: 18, width: "calc(100% - " + SIZE.FULL_SIDE * 2 + "px)", height: 24, fontSize: 15, lineHeight: "24px", textColor: MediaView.OVER_FILM.text, ellipsis: 1 });

    // GROUP: The words over the film
    box.subtitlePlate = createPlate();
    box.lblSubtitles = box.subtitlePlate.label;
    box.waitingPlate = createPlate();
    box.waitingPlate.top = "calc(50% - " + (SIZE.BAR + SIZE.PLATE) / 2 + "px)"; // (a sound: under its line)
    box.lblWaiting = box.waitingPlate.label;
    box.lblWaiting.role = "status";

    // BOX: The time line (its marks, or the wave of a sound). WHY before the bar and over it: Tab reaches the time
    // first, and the line takes the presses at the edge of the bar
    box.track = startBox({ left: 0, top: 0, width: 0, height: SIZE.TRACK, color: "transparent", clickable: 1, clipContent: 0, cursor: "pointer", zIndex: 1, role: "slider", tabIndex: 0, aria: { label: box.seekText, valuemin: 0 } });
        box.timeLine = createTimeLine();
        box.waveShape = createWave();
    endBox();
    box.rulerMarks = [];

    // BOX: The time (and the picture) of the moment under the mouse
    box.bubble = startBox({ left: 0, top: 0, width: 48, height: 24, border: 1, round: 6, boxShadow: "0 3px 12px rgba(0, 0, 0, 0.18)", zIndex: 2, visible: 0 });
        box.glimpseStage = Box({ left: 3, top: 3, width: SIZE.GLIMPSE_WIDTH, height: SIZE.GLIMPSE_HEIGHT, round: 3, visible: 0 });
        box.lblBubble = Label({ left: 0, top: 2, width: "100%", height: 18, fontSize: 12, lineHeight: "18px", textAlign: "center", css: MediaView.TIME_FONT });
    endBox();

    // BOX: The bar
    box.bar = startBox({ left: 0, top: 0, width: "100%", height: SIZE.BAR, color: "transparent", clipContent: 0, clickable: 1 });
        // GROUP: The time
        HGroup({ left: SIZE.BAR_PADDING, top: 0, width: "auto", height: SIZE.BAR, align: "left center", clipContent: 0 });
            createKey("play", togglePlay);
            createKey("back", function () { stepTime(-SIZE.STEP); });
            createKey("forward", function () { stepTime(SIZE.STEP); });
            box.times = HGroup({ hug: 1, align: "left center", gap: 4, css: { marginLeft: "8px" } });
                box.lblNow = Label({ width: "auto", fontSize: 13, css: MediaView.TIME_FONT });
                box.lblAll = Label({ width: "auto", fontSize: 13, css: MediaView.TIME_FONT });
            endGroup();
        endGroup();
        // GROUP: The sound and the picture
        HGroup({ width: "auto", height: SIZE.BAR, align: "right center", clipContent: 0 }).props({ top: 0, right: SIZE.BAR_PADDING });
            createVolume();
            createKey("speed", openSpeeds, SIZE.SPEED_KEY);
            createKey("subtitles", toggleSubtitles);
            createKey("repeat", toggleRepeat);
            createKey("more", openMore);
            createKey("full", toggleFullscreen);
        endGroup();
        // LABEL: The time of the one row
        box.lblRowTime = Label({ width: "auto", height: SIZE.BAR, fontSize: 12, lineHeight: SIZE.BAR + "px", css: MediaView.TIME_FONT });
        box.lblRowTime.props({ top: 0, right: SIZE.BAR_PADDING + 4 });
    endBox();

    box.btnPlay = keys.play;
    box.btnBack = keys.back;
    box.btnForward = keys.forward;
    box.btnVolume = keys.volume;
    box.btnSpeed = keys.speed;
    box.btnSubtitles = keys.subtitles;
    box.btnRepeat = keys.repeat;
    box.btnMore = keys.more;
    box.btnFullscreen = keys.full;

    // *** OBJECT INIT CODE:
    setKey("back", "back", box.backText);
    setKey("forward", "forward", box.forwardText);
    setKey("subtitles", "subtitles", box.subtitlesText);
    setKey("repeat", "repeat", box.repeatText);
    setKey("more", "more", box.moreText);
    keys.speed.aria = { haspopup: "menu" };
    keys.more.aria = { haspopup: "menu" };
    for (const part of [box.bar, box.track, box.shade, box.lblFilm]) part.setMotion("opacity 0.25s");

    makeTrack(box.track, box.track, {
        onPoint: function (share) {
            pointedTime = (share === null || !hasLength()) ? null : share * media.duration;
            paintTime();
        },
        onStart: function () {
            isDragging = true;
            wasPlaying = !media.paused;
            if (!isAudio) media.pause();
        },
        onDrag: function (share) {
            if (!hasLength()) return;
            pointedTime = share * media.duration;
            if (isAudio) heldTime = pointedTime;
            else seekTo(pointedTime);
            paintTime();
        },
        onEnd: function () {
            const place = heldTime;
            isDragging = false;
            heldTime = null;
            pointedTime = null;
            if (place !== null) seekTo(place);
            if (wasPlaying && !isAudio) box.play();
            paintKeys();
            paintTime();
            showBar();
        },
    });
    box.track.on("focus", function () {
        hasKeyboard = box.track.elem.matches(":focus-visible");
        paintTime();
    });
    box.track.on("blur", function () {
        hasKeyboard = false;
        paintTime();
    });

    if (!isAudio) {
        box.listenTo(media, "click", togglePlay);
        box.listenTo(media, "dblclick", toggleFullscreen);
    }
    box.listenTo(media, "play", function () {
        hasStarted = true;
        paintStage();
        paintKeys();
        follow();
        showBar();
    });
    box.listenTo(media, "pause", function () {
        endWaiting();
        paintKeys();
        showBar();
    });
    box.listenTo(media, "ended", paintKeys);
    box.listenTo(media, "waiting", startWaiting);
    for (const name of ["playing", "canplay", "emptied"]) box.listenTo(media, name, endWaiting);
    for (const name of ["timeupdate", "progress"]) box.listenTo(media, name, paintTime);
    box.listenTo(media, "seeked", onSeeked);
    box.listenTo(media, "durationchange", function () {
        readWave();
        refreshLayout();
    });
    box.listenTo(media, "error", function () { if (media.hasAttribute("src")) fail(); });
    box.listenTo(box.cover.elem, "error", function () { box.setCoverFile(""); });

    const openElsewhere = function () { if (box.onOpen) box.onOpen(box); };
    box.btnOpen.setFocusRing(box.style.focus);
    box.btnOpen.on("click", openElsewhere);
    box.btnOpen.on("keydown", function (self, event) { pressWithKey(event, openElsewhere); });

    for (const name of ["fullscreenchange", "webkitfullscreenchange"]) box.listenTo(document, name, onFullscreenChange);
    box.on("pointermove", function () { if (isFull) showBar(); });
    box.bar.on("pointerenter", function () { isPointerOnBar = true; });
    box.bar.on("pointerleave", function () { isPointerOnBar = false; });

    box.on("keydown", function (self, event) {
        if (isFull) showBar();
        if (event.ctrlKey || event.metaKey || event.altKey || !hasFile()) return;
        const steps = { ArrowLeft: -SIZE.KEY_STEP, ArrowRight: SIZE.KEY_STEP, PageDown: -SIZE.PAGE_STEP, PageUp: SIZE.PAGE_STEP };
        if (event.key === " ") {
            if (!event.repeat) togglePlay(); // (a held Space plays or pauses once)
        } else if (steps[event.key]) stepTime(steps[event.key]);
        else if (event.key === "Home") seekTo(0);
        else return;
        event.preventDefault();
        event.stopPropagation();
    });

    box.onResize(refreshLayout);

    changeVolume(Number(box.volume), box.muted);
    setSpeed(Number(box.speed));
    box.setRepeat(box.repeat);
    if (box.waveLevels) wave = { state: "ready", levels: box.waveLevels, share: 1 };
    if (box.subtitles) cues = MediaView.readSubtitles(box.subtitles);
    openFile(box.mediaFile);

    return endObject(box);
};

// *** NUMBERS:
MediaView.SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
MediaView.SIZE = { // px, but where a line says another thing
    BAR: 44,
    BAR_PADDING: 8,
    KEY: 32,
    KEY_HEIGHT: 28,
    KEY_ROUND: 6,
    SPEED_KEY: 44,
    OFF_OPACITY: 0.35, // A key with no file
    LINE: 3, // The time line; LINE_TALL: under the mouse, dragged, with the keyboard
    LINE_TALL: 5,
    KNOB: 13,
    TRACK: 17, // The room for the pointer around the line; TRACK_OVER: the part of it over the line
    TRACK_OVER: 9,
    VOLUME: 64,
    VOLUME_KNOB: 10,
    VOLUME_STEP: 0.05, // An arrow key (a share)
    SPEEDS_WIDTH: 110,
    START: 56, // The large key of a film that did not begin
    GLIMPSE_WIDTH: 112, // The picture of a moment
    GLIMPSE_HEIGHT: 63,
    GLIMPSE_FROM: 130, // A lower film has only the time over its line
    GLIMPSE_REST: 10000, // ms
    SIDE: 16, // Beside the title and the wave of a sound
    HEAD: 44, // The title of a sound, and its picture
    HEAD_GAP: 12,
    HEAD_SPACE: 18, // Between it and the wave
    HEAD_EDGES: 34, // Over it and under the wave
    HEAD_FROM: 128, // A lower stage has only the wave
    WAVE_EDGES: 60,
    LOWEST_WAVE: 24,
    HIGHEST_WAVE: 140,
    WAVE_BAR: 3,
    WAVE_GAP: 2,
    WAVE_LINE_OVER: 5, // The line of now goes this far over the wave
    PLATE: 30, // The height of a word on a dark plate (the wait)
    WAVE_RING: 6, // The ring of the keyboard stands this far around the wave
    RULER: 46, // The plain line of a sound with its marks; RULER_LINE: where it is in it
    RULER_LINE: 6,
    RULER_MARK: 64, // The room of a mark
    ROW_UP_TO: 64, // A sound this high is one row
    ROW_LEFT: 50,
    ROW_WAVE: 28,
    ROW_TIME: 72,
    ROW_TIME_SPACE: 24,
    NARROW_UNDER: 320, // A narrower bar has its other keys in a list
    SUBTITLES: 15,
    SUBTITLES_OVER: 18, // Between them and the bar
    FULL_SUBTITLES: 24,
    FULL_SIDE: 24,
    FULL_BOTTOM: 12,
    FULL_LINE_OVER: 4,
    BAR_REST: 2000, // ms: the bar of the full screen goes when the mouse rests so long
    CLICK_TIME: 400, // ms
    STEP: 10, // seconds: the two keys; KEY_STEP: an arrow, PAGE_STEP: Page Up and Page Down
    KEY_STEP: 5,
    PAGE_STEP: 60,
    SHORT_SOUND: 30, // seconds: a shorter one moves its line at every picture of the screen
    LONGEST_READ: 1200, // seconds: a longer sound is not read for its wave
};
MediaView.WAVE_RATE = 8000; // samples a second: enough for a wave, a sixth of the memory
MediaView.WAVE_PARTS = 2000;
MediaView.TIME_FONT = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }; // WHY: the numbers do not push each other while they run
MediaView.FILM_PLATE = "rgba(20, 20, 19, 0.72)";
MediaView.FILM_SHADE = "linear-gradient(to top, rgba(0, 0, 0, 0.66), transparent 150px), linear-gradient(to bottom, rgba(0, 0, 0, 0.45), transparent 90px)";
// The colors of the bar over a film (the full screen): the same in every package
MediaView.OVER_FILM = {
    stage: "#000000", ink: "#FFFFFF", onInk: "#141413", wave: White(0.3), text: White(0.95), soft: White(0.7), line: White(0.35), focus: "#FFFFFF", danger: "#FF9F93",
    hover: White(0.16), plate: "rgba(20, 20, 19, 0.92)", plateLine: White(0.16),
};

// *** HELPERS:

// On a paper of 24 x 24, in the color of the text around it. A line of 1.8; play and pause are full, as they are looked for first
MediaView.ICONS = {
    play: { fill: "M8 5.2v13.6q0 1 .9.5l10.6-6.5q.8-.8 0-1.5L8.9 4.7q-.9-.5-.9.5z" },
    pause: { fill: "M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" },
    again: { line: "M5 12a7 7 0 1 0 2.2-5.1M5 3.5V7.5h4" },
    back: { line: "M5 12a7 7 0 1 0 2.2-5.1M5 3.5V7.5h4", word: "10" },
    forward: { line: "M19 12a7 7 0 1 1-2.2-5.1M19 3.5V7.5h-4", word: "10" },
    volume: { line: "M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM15.5 9q2 3 0 6M18.2 6.8q3.6 5.2 0 10.4" },
    muted: { line: "M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM16 9.5l5 5M21 9.5l-5 5" },
    subtitles: { line: "M3.5 5.5h17v13h-17zM7 14.5h5M14.5 14.5H17" },
    repeat: { line: "M5 11V9.5q0-2.5 2.5-2.5H19M16 4l3 3-3 3M19 13v1.5q0 2.5-2.5 2.5H5M8 20l-3-3 3-3" },
    full: { line: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" },
    small: { line: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" },
    more: { fill: "M6.8 12a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0zM13.6 12a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0zM20.4 12a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0z" },
    film: { line: "M3.5 5.5h17v13h-17zM3.5 9.8h17M3.5 14.2h17M8 5.5v4.3M8 14.2v4.3M16 5.5v4.3M16 14.2v4.3" },
    sound: { line: "M9 17.5V6l10-2.5v11.5M9 17.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 1 1 5.6 0M19 15a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 1 1 5.6 0" },
};

MediaView.icon = function (name, size = 18, margin = "5px 7px") {
    const { line = "", fill = "", word = "" } = MediaView.ICONS[name];
    const parts = [
        (line) ? '<path d="' + line + '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' : "",
        (fill) ? '<path d="' + fill + '" fill="currentColor"/>' : "",
        (word) ? '<text x="12" y="15.2" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="700" fill="currentColor">' + word + "<\/text>" : "",
    ];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" aria-hidden="true" style="display:block;margin:' + margin + '">' + parts.join("") + "<\/svg>";
};

// 75 -> "1:15". length: of the whole file: with hours from one hour, with tenths under one second
MediaView.clock = function (seconds, length = seconds, locale = "") {
    if (!Number.isFinite(seconds)) return "--:--";
    const whole = Math.floor(seconds);
    const minutes = Math.floor(whole / 60);
    const rest = basic.twoDigitFormat(whole % 60);
    if (length >= 3600) return Math.floor(minutes / 60) + ":" + basic.twoDigitFormat(minutes % 60) + ":" + rest;
    if (!(length < 1)) return minutes + ":" + rest;
    const decimalMark = (1.5).toLocaleString(locale || "en-US").charAt(1);
    return minutes + ":" + rest + decimalMark + Math.floor((seconds % 1) * 10 + 0.001);
};

// The time between two marks of a line this long, with room for this many of them
MediaView.rulerStep = function (length, mostMarks) {
    const steps = [1, 2, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600, 7200];
    return steps.find(step => length / step <= Math.min(mostMarks, 7)) || Math.ceil(length / 7 / 3600) * 3600;
};

// The shape of a wave, as a picture that lets a color through: a bar of 3 px, a gap of 2, the same up and down. share: how
// much of the sound the levels are; the rest is dots
MediaView.waveMask = function (levels, share, width, height) {
    const { WAVE_BAR, WAVE_GAP } = MediaView.SIZE;
    const count = Math.floor((width + WAVE_GAP) / (WAVE_BAR + WAVE_GAP));
    const loudest = levels.reduce((most, level) => Math.max(most, level), 0);
    const whole = levels.length / (share || 1); // how many levels the whole sound has
    let bars = "";
    for (let index = 0; index < count; index++) {
        const from = Math.floor(index / count * whole);
        const to = Math.max(from + 1, Math.floor((index + 1) / count * whole));
        let level = 0;
        for (let place = from; place < Math.min(to, levels.length); place++) level = Math.max(level, levels[place]);
        const high = Math.max(WAVE_BAR, (loudest) ? Math.round(level / loudest * height) : 0);
        bars += '<rect x="' + index * (WAVE_BAR + WAVE_GAP) + '" y="' + (height - high) / 2 + '" width="' + WAVE_BAR + '" height="' + high + '" rx="' + WAVE_BAR / 2 + '"/>';
    }
    const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">' + bars + "<\/svg>";
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(picture) + '")';
};

// How loud each part of a sound file is. WHY a slow context: it opens the sound with 8000 samples a second
MediaView.readLevels = async function (file) {
    const answer = await fetch(file);
    const bytes = await answer.arrayBuffer();
    const context = new OfflineAudioContext(1, 1, MediaView.WAVE_RATE);
    const sound = await context.decodeAudioData(bytes);
    const samples = sound.getChannelData(0);
    const size = Math.max(1, Math.ceil(samples.length / MediaView.WAVE_PARTS));
    const levels = [];
    for (let start = 0; start < samples.length; start += size) {
        const end = Math.min(samples.length, start + size);
        let sum = 0;
        for (let place = start; place < end; place++) sum += samples[place] * samples[place];
        levels.push(Math.sqrt(sum / (end - start)));
    }
    return levels;
};

// The text of an .srt or a .vtt file -> [{ start, end, text }]
MediaView.readSubtitles = function (text) {
    const TIMES = /^\s*((?:\d+:)?\d{1,2}:\d{1,2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{1,2}[.,]\d{1,3})/;
    const secondsOf = function (words) {
        return words.replace(",", ".").split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
    };
    const found = [];
    let cue = null;
    for (const line of String(text).split(/\r\n?|\n/)) {
        const times = TIMES.exec(line);
        if (times) {
            cue = { start: secondsOf(times[1]), end: secondsOf(times[2]), text: "" };
            found.push(cue);
        } else if (!line.trim()) {
            cue = null;
        } else if (cue) {
            cue.text += ((cue.text) ? "\n" : "") + MediaView.plainSubtitle(line);
        }
    }
    return found.filter(entry => entry.text && entry.end > entry.start);
};

// WHY: the marks of a subtitle (<i>, {\an8}) are not drawn, and its text is never read as HTML
MediaView.plainSubtitle = function (line) {
    const signs = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " ", "&lrm;": "", "&rlm;": "" };
    return line.replace(/<[^>]*>|\{\\[^}]*\}/g, "").replace(/&(amp|lt|gt|nbsp|lrm|rlm);/g, sign => signs[sign]).trim();
};

// The dark package of a menu over a film
MediaView.darkMenu = function (styleName) {
    return (styleName.startsWith("minimal")) ? "minimalDark" : "dark";
};

// *** STYLE PACKAGES:
MediaView.styles = {
    light: MediaViewDefaults.style,
    dark: {
        box: { color: "#232423" }, stage: "#181918", ink: "#EDEDEB", onInk: "#232423", wave: White(0.28), text: White(0.88), soft: White(0.6), line: White(0.18),
        focus: "#7FB6DE", danger: "#FF9F93", hover: White(0.08), plate: "#2F302F", plateLine: White(0.14),
    },
};

// The minimal theme (_designs/minimal-theme.htm) from its colors: MinimalAccent makes the packages in a color of the page
// from the same function.
MediaView.createMinimalStyle = function (c) {
    return {
        box: { color: c.ground, round: 0 }, stage: (c.dark) ? MediaView.deeper(c.ground) : c.stage, ink: c.ink, onInk: c.onInk || c.ground,
        wave: c.wave, text: c.text, soft: c.soft, line: c.line, focus: c.focus, danger: c.danger, hover: c.hover, plate: c.plate, plateLine: c.line,
    };
};
// WHY: a dark window of another color keeps its own tone behind a picture
MediaView.deeper = function (color) {
    return "color-mix(in srgb, " + color + " 65%, black)";
};
MediaView.MINIMAL_COLORS = {
    ground: "#FFFFFF", stage: "#F3F3F1", ink: "#1F1F1F", onInk: "#FFFFFF", wave: Black(0.24), text: Black(0.85), soft: Black(0.55), line: Black(0.2), hover: Black(0.06),
    plate: "#FFFFFF", focus: "#3D8BD9", danger: "#C24A36", scrollBar: "#373836", packageName: "minimal", dark: false,
};
MediaView.MINIMAL_DARK_COLORS = {
    ground: "#1A1A19", ink: "#EDEDEB", onInk: "#1A1A19", wave: White(0.26), text: White(0.88), soft: White(0.55), line: White(0.18), hover: White(0.08),
    plate: "#232423", focus: "#7FB6DE", danger: "#FF9F93", scrollBar: "#CFCFCD", packageName: "minimalDark", dark: true,
};
MediaView.styles.minimal = MediaView.createMinimalStyle(MediaView.MINIMAL_COLORS);
MediaView.styles.minimalDark = MediaView.createMinimalStyle(MediaView.MINIMAL_DARK_COLORS);
