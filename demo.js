(function () {
    const CUSTOM_SAMPLE = [
        "..#........",
        "....#......",
        ".###.......",
        "...........",
        ".....###...",
        ".....#.....",
        "......#...."
    ].join("\n");

    function init() {
        const canvas = document.getElementById("automata-canvas");
        const controls = {
            playPause: document.getElementById("playPauseBtn"),
            step: document.getElementById("stepBtn"),
            rewind: document.getElementById("rewindBtn"),
            rewindMany: document.getElementById("rewindManyBtn"),
            resetShowcase: document.getElementById("showcaseBtn"),
            randomize: document.getElementById("randomizeBtn"),
            clear: document.getElementById("clearBtn"),
            presetSelect: document.getElementById("presetSelect"),
            loadPreset: document.getElementById("loadPresetBtn"),
            customInput: document.getElementById("customPatternInput"),
            loadCustom: document.getElementById("loadCustomBtn"),
            pulseCenter: document.getElementById("pulseCenterBtn"),
            clickMode: document.getElementById("clickModeSelect"),
            palette: document.getElementById("paletteSelect"),
            fps: document.getElementById("fpsRange"),
            fpsValue: document.getElementById("fpsValue"),
            trail: document.getElementById("trailRange"),
            trailValue: document.getElementById("trailValue"),
            cellSize: document.getElementById("cellSizeRange"),
            cellSizeValue: document.getElementById("cellSizeValue"),
            generation: document.getElementById("statGeneration"),
            active: document.getElementById("statActive"),
            history: document.getElementById("statHistory"),
            phase: document.getElementById("statPhase"),
            docToggle: document.getElementById("docToggleBtn"),
            docPanel: document.getElementById("docPanel")
        };

        const engine = new window.AutomataEngine(canvas, {
            cellSize: 8,
            fps: 15,
            trailStates: 12,
            historyLimit: 1200,
            onStatsChange: updateStats
        });

        function updateStats(stats) {
            controls.generation.textContent = String(stats.generation);
            controls.active.textContent = String(stats.activeCells);
            controls.history.textContent = String(stats.historyDepth);
            controls.phase.textContent = stats.phase;
            controls.playPause.textContent = engine.running ? "Pause" : "Play";
        }

        function populatePresets() {
            Object.entries(window.AutomataEngine.PRESETS).forEach(([key, preset]) => {
                const option = document.createElement("option");
                option.value = key;
                option.textContent = preset.label;
                controls.presetSelect.appendChild(option);
            });
        }

        populatePresets();
        controls.customInput.value = CUSTOM_SAMPLE;
        engine.attach();

        controls.docToggle.addEventListener("click", () => {
            const expanded = controls.docToggle.getAttribute("aria-expanded") === "true";
            controls.docToggle.setAttribute("aria-expanded", String(!expanded));
            controls.docToggle.textContent = expanded ? "展开参数说明" : "收起参数说明";
            controls.docPanel.hidden = expanded;
        });

        controls.playPause.addEventListener("click", () => {
            engine.togglePlayback();
            controls.playPause.textContent = engine.running ? "Pause" : "Play";
        });

        controls.step.addEventListener("click", () => {
            engine.pause();
            engine.stepForward();
        });

        controls.rewind.addEventListener("click", () => {
            engine.rewind(1);
        });

        controls.rewindMany.addEventListener("click", () => {
            engine.rewind(30);
        });

        controls.resetShowcase.addEventListener("click", () => {
            engine.loadShowcaseWord("HRONRAD");
            engine.play();
        });

        controls.randomize.addEventListener("click", () => {
            engine.randomize();
        });

        controls.clear.addEventListener("click", () => {
            engine.clear();
        });

        controls.loadPreset.addEventListener("click", () => {
            engine.loadPreset(controls.presetSelect.value);
            engine.play();
        });

        controls.loadCustom.addEventListener("click", () => {
            engine.loadAsciiPattern(controls.customInput.value);
            engine.pause();
        });

        controls.pulseCenter.addEventListener("click", () => {
            engine.injectPulse(Math.floor(engine.cols / 2), Math.floor(engine.rows / 2), {
                radius: 8,
                thickness: 2,
                density: 0.95
            });
        });

        controls.palette.addEventListener("change", (event) => {
            engine.setPalette(event.target.value);
        });

        controls.fps.addEventListener("input", (event) => {
            const value = Number.parseInt(event.target.value, 10);
            engine.setFps(value);
            controls.fpsValue.textContent = String(value);
        });

        controls.trail.addEventListener("input", (event) => {
            const value = Number.parseInt(event.target.value, 10);
            engine.setTrailStates(value);
            controls.trailValue.textContent = String(value);
        });

        controls.cellSize.addEventListener("input", (event) => {
            const value = Number.parseInt(event.target.value, 10);
            engine.setCellSize(value);
            controls.cellSizeValue.textContent = String(value);
        });

        canvas.addEventListener("click", (event) => {
            const { col, row } = engine.screenToCell(event.clientX, event.clientY);
            if (controls.clickMode.value === "pulse") {
                engine.injectPulse(col, row, { radius: 7, thickness: 2, density: 0.9 });
                return;
            }
            engine.toggleCell(col, row);
        });

        window.addEventListener("keydown", (event) => {
            if (event.code === "Space") {
                event.preventDefault();
                engine.togglePlayback();
                controls.playPause.textContent = engine.running ? "Pause" : "Play";
            } else if (event.code === "ArrowRight") {
                engine.pause();
                engine.stepForward();
            } else if (event.code === "ArrowLeft") {
                engine.rewind(1);
            }
        });

        engine.loadShowcaseWord("HRONRAD");
        engine.play();
    }

    window.addEventListener("DOMContentLoaded", init);
})();
