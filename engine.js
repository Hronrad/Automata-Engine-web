(function () {
    const FONT = {
        H: [[1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1]],
        R: [[1, 1, 1, 1, 0], [1, 0, 0, 0, 1], [1, 1, 1, 1, 0], [1, 0, 1, 0, 0], [1, 0, 0, 1, 1]],
        O: [[0, 1, 1, 1, 0], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [0, 1, 1, 1, 0]],
        N: [[1, 0, 0, 0, 1], [1, 1, 0, 0, 1], [1, 0, 1, 0, 1], [1, 0, 0, 1, 1], [1, 0, 0, 0, 1]],
        A: [[0, 1, 1, 1, 0], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1]],
        D: [[1, 1, 1, 1, 0], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 0]]
    };

    const PRESETS = {
        gosperGun: {
            label: "Gosper Glider Gun",
            width: 36,
            height: 9,
            cells: [
                [24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
                [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3], [0, 4], [1, 4], [10, 4],
                [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5],
                [22, 5], [24, 5], [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8]
            ]
        },
        pulsar: {
            label: "Pulsar",
            width: 13,
            height: 13,
            cells: [
                [2, 0], [3, 0], [4, 0], [8, 0], [9, 0], [10, 0],
                [0, 2], [5, 2], [7, 2], [12, 2], [0, 3], [5, 3], [7, 3], [12, 3],
                [0, 4], [5, 4], [7, 4], [12, 4], [2, 5], [3, 5], [4, 5], [8, 5], [9, 5], [10, 5],
                [2, 7], [3, 7], [4, 7], [8, 7], [9, 7], [10, 7], [0, 8], [5, 8], [7, 8], [12, 8],
                [0, 9], [5, 9], [7, 9], [12, 9], [0, 10], [5, 10], [7, 10], [12, 10],
                [2, 12], [3, 12], [4, 12], [8, 12], [9, 12], [10, 12]
            ]
        },
        pentadecathlon: {
            label: "Pentadecathlon",
            width: 10,
            height: 3,
            cells: [
                [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1],
                [0, 0], [0, 2], [9, 0], [9, 2]
            ]
        },
        glider: {
            label: "Glider",
            width: 3,
            height: 3,
            cells: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]
        },
        acorn: {
            label: "Acorn",
            width: 7,
            height: 3,
            cells: [[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]]
        }
    };

    class AutomataEngine {
        constructor(canvas, options = {}) {
            this.canvas = canvas;
            this.ctx = canvas.getContext("2d");
            this.wrap = options.wrap !== false;
            this.cellSize = options.cellSize || 8;
            this.fps = options.fps || 15;
            this.trailStates = options.trailStates || 12;
            this.historyLimit = options.historyLimit || 900;
            this.background = options.background || "#050816";
            this.gridColor = options.gridColor || "rgba(255, 255, 255, 0.05)";
            this.palette = options.palette || "neon";
            this.word = options.word || "HRONRAD";
            this.showGrid = options.showGrid !== false;
            this.running = false;
            this.frameHandle = 0;
            this.lastFrameTime = 0;
            this.cols = 0;
            this.rows = 0;
            this.grid = new Uint16Array(0);
            this.buffer = new Uint16Array(0);
            this.history = [];
            this.historyFloor = null;
            this.generation = 0;
            this.currentPhase = "manual";
            this.phaseTimer = 0;
            this.strokeRadius = 1;
            this.evolveLimit = this.fps * 20;
            this.statsListener = options.onStatsChange || null;
            this.phaseListener = options.onPhaseChange || null;
            this.resizeObserver = null;
        }

        static get PRESETS() {
            return PRESETS;
        }

        attach() {
            const onResize = () => {
                this.resize();
                this.render();
            };

            window.addEventListener("resize", onResize);
            this.resizeObserver = onResize;
            this.resize();
            this.render();
            return this;
        }

        detach() {
            if (this.resizeObserver) {
                window.removeEventListener("resize", this.resizeObserver);
                this.resizeObserver = null;
            }
            this.pause();
        }

        createGrid() {
            return new Uint16Array(this.cols * this.rows);
        }

        cloneGrid(source) {
            return new Uint16Array(source);
        }

        captureState() {
            return {
                grid: this.cloneGrid(this.grid),
                generation: this.generation,
                currentPhase: this.currentPhase,
                phaseTimer: this.phaseTimer,
                strokeRadius: this.strokeRadius
            };
        }

        restoreState(snapshot, cloneGrid = true) {
            if (!snapshot) {
                return;
            }

            this.grid = cloneGrid ? this.cloneGrid(snapshot.grid) : snapshot.grid;
            this.generation = snapshot.generation;
            this.currentPhase = snapshot.currentPhase;
            this.phaseTimer = snapshot.phaseTimer;
            this.strokeRadius = snapshot.strokeRadius;

            if (this.buffer.length !== this.grid.length) {
                this.buffer = this.createGrid();
            }
        }

        resize() {
            const previousCols = this.cols;
            const previousRows = this.rows;
            const previous = this.grid.length ? this.cloneGrid(this.grid) : null;
            const rect = this.canvas.getBoundingClientRect();
            const width = Math.max(320, Math.floor(rect.width || this.canvas.width || 960));
            const height = Math.max(240, Math.floor(rect.height || this.canvas.height || 640));

            this.canvas.width = width;
            this.canvas.height = height;
            this.cols = Math.max(1, Math.floor(width / this.cellSize));
            this.rows = Math.max(1, Math.floor(height / this.cellSize));

            this.grid = this.createGrid();
            this.buffer = this.createGrid();

            if (previous) {
                const copyCols = Math.min(previousCols, this.cols);
                const copyRows = Math.min(previousRows, this.rows);
                for (let row = 0; row < copyRows; row++) {
                    for (let col = 0; col < copyCols; col++) {
                        this.grid[this.xyToIndex(col, row)] = previous[row * previousCols + col];
                    }
                }
            }

            this.resetHistoryToCurrentFrame();
        }

        xyToIndex(col, row) {
            return row * this.cols + col;
        }

        inBounds(col, row) {
            return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
        }

        wrapCoord(value, max) {
            return ((value % max) + max) % max;
        }

        snapshot() {
            this.history.push(this.captureState());
            if (this.history.length > this.historyLimit) {
                this.history.shift();
            }
        }

        resetHistoryToCurrentFrame() {
            this.history = [];
            this.historyFloor = this.captureState();
        }

        emitPhaseChange(previousPhase, currentPhase) {
            if (typeof this.phaseListener === "function" && previousPhase !== currentPhase) {
                this.phaseListener({ previousPhase, currentPhase });
            }
        }

        emitStats() {
            if (typeof this.statsListener !== "function") {
                return;
            }

            let activeCells = 0;
            for (let index = 0; index < this.grid.length; index++) {
                if (this.grid[index] === 1 || this.grid[index] >= 100) {
                    activeCells++;
                }
            }

            this.statsListener({
                generation: this.generation,
                activeCells,
                historyDepth: this.history.length,
                phase: this.currentPhase,
                cols: this.cols,
                rows: this.rows
            });
        }

        setPalette(mode) {
            this.palette = mode;
            this.render();
        }

        setCellSize(size) {
            this.cellSize = Math.max(4, Math.min(24, size));
            this.resize();
            this.render();
        }

        setFps(value) {
            this.fps = Math.max(1, value);
            this.evolveLimit = this.fps * 20;
        }

        setTrailStates(value) {
            this.trailStates = Math.max(3, value);
            this.render();
        }

        clear() {
            this.pause();
            this.grid.fill(0);
            this.buffer.fill(0);
            this.generation = 0;
            this.currentPhase = "manual";
            this.phaseTimer = 0;
            this.strokeRadius = 1;
            this.resetHistoryToCurrentFrame();
            this.render();
        }

        randomize(density = 0.18) {
            this.pause();
            this.clear();
            for (let index = 0; index < this.grid.length; index++) {
                this.grid[index] = Math.random() < density ? 1 : 0;
            }
            this.resetHistoryToCurrentFrame();
            this.render();
        }

        play() {
            if (this.running) {
                return;
            }
            this.running = true;
            this.lastFrameTime = 0;
            this.frameHandle = window.requestAnimationFrame((timestamp) => this.loop(timestamp));
        }

        pause() {
            this.running = false;
            if (this.frameHandle) {
                window.cancelAnimationFrame(this.frameHandle);
                this.frameHandle = 0;
            }
        }

        togglePlayback() {
            if (this.running) {
                this.pause();
            } else {
                this.play();
            }
        }

        rewind(steps = 1) {
            this.pause();
            const safeSteps = Math.max(0, Math.floor(steps));
            for (let step = 0; step < safeSteps; step++) {
                if (!this.history.length) {
                    break;
                }
                this.restoreState(this.history.pop(), false);
            }

            if (safeSteps > 0 && this.historyFloor && this.history.length === 0) {
                this.restoreState(this.historyFloor);
            }

            this.render();
        }

        stepForward() {
            if (this.currentPhase === "manual") {
                this.snapshot();
                this.computeNextGeneration();
                this.generation++;
            } else {
                this.advanceShowcase();
            }
            this.render();
        }

        getExpandFrames() {
            const baseExpansion = Math.max(4, this.trailStates);
            return Math.max(3, Math.floor(baseExpansion * 0.75));
        }

        getRenderState(state, expandFrames) {
            if (state < 100) {
                return state;
            }

            const layer = state - 100;
            if (layer === 0) {
                return 1;
            }

            const distanceFromOuter = expandFrames - layer;
            const value = (this.trailStates - 1) - distanceFromOuter;
            return Math.max(2, Math.min(this.trailStates - 1, value));
        }

        loadShowcaseWord(word = this.word) {
            this.pause();
            this.word = word.toUpperCase();
            this.grid.fill(0);
            this.generation = 0;
            this.currentPhase = "hold_text";
            this.phaseTimer = 0;
            this.strokeRadius = 1;

            const baseWidth = this.word.length * 5 + (this.word.length - 1) * 2;
            let scale = Math.floor((this.cols * 0.8) / baseWidth);
            scale = Math.max(1, Math.min(6, scale));

            const letterWidth = 5 * scale;
            const spacing = 2 * scale;
            const totalWidth = this.word.length * letterWidth + (this.word.length - 1) * spacing;
            let startX = Math.max(0, Math.floor((this.cols - totalWidth) / 2));
            const startY = Math.max(0, Math.floor((this.rows - 5 * scale) / 2));

            for (const character of this.word) {
                const pattern = FONT[character];
                if (!pattern) {
                    startX += letterWidth + spacing;
                    continue;
                }

                for (let row = 0; row < 5; row++) {
                    for (let col = 0; col < 5; col++) {
                        if (pattern[row][col] !== 1) {
                            continue;
                        }
                        for (let dy = 0; dy < scale; dy++) {
                            for (let dx = 0; dx < scale; dx++) {
                                const posX = startX + col * scale + dx;
                                const posY = startY + row * scale + dy;
                                if (this.inBounds(posX, posY)) {
                                    this.grid[this.xyToIndex(posX, posY)] = 100;
                                }
                            }
                        }
                    }
                }

                startX += letterWidth + spacing;
            }

            this.resetHistoryToCurrentFrame();
            this.render();
        }

        loadPreset(name, options = {}) {
            const preset = PRESETS[name];
            if (!preset) {
                return;
            }

            this.pause();
            if (options.clear !== false) {
                this.clear();
            }

            const originX = options.center === false
                ? (options.col || 0)
                : Math.floor((this.cols - preset.width) / 2);
            const originY = options.center === false
                ? (options.row || 0)
                : Math.floor((this.rows - preset.height) / 2);

            this.stampPattern(preset.cells, originX, originY, 1);
            this.currentPhase = "manual";
            this.phaseTimer = 0;
            this.strokeRadius = 1;
            this.resetHistoryToCurrentFrame();
            this.render();
        }

        parseAsciiPattern(text) {
            const lines = text
                .trim()
                .split("\n")
                .map((line) => line.trimEnd())
                .filter(Boolean);

            const cells = [];
            let width = 0;
            lines.forEach((line, row) => {
                width = Math.max(width, line.length);
                for (let col = 0; col < line.length; col++) {
                    if ("#O1X@".includes(line[col])) {
                        cells.push([col, row]);
                    }
                }
            });

            return {
                width,
                height: lines.length,
                cells
            };
        }

        loadAsciiPattern(text, options = {}) {
            const pattern = this.parseAsciiPattern(text);
            this.pause();
            if (options.clear !== false) {
                this.clear();
            }

            const originX = options.center === false
                ? (options.col || 0)
                : Math.floor((this.cols - pattern.width) / 2);
            const originY = options.center === false
                ? (options.row || 0)
                : Math.floor((this.rows - pattern.height) / 2);

            this.stampPattern(pattern.cells, originX, originY, 1);
            this.currentPhase = "manual";
            this.phaseTimer = 0;
            this.strokeRadius = 1;
            this.resetHistoryToCurrentFrame();
            this.render();
        }

        stampPattern(cells, originX, originY, state = 1) {
            cells.forEach(([dx, dy]) => {
                let col = originX + dx;
                let row = originY + dy;

                if (this.wrap) {
                    col = this.wrapCoord(col, this.cols);
                    row = this.wrapCoord(row, this.rows);
                }

                if (this.inBounds(col, row)) {
                    this.grid[this.xyToIndex(col, row)] = state;
                }
            });
        }

        toggleCell(col, row) {
            if (!this.inBounds(col, row)) {
                return;
            }
            const index = this.xyToIndex(col, row);
            this.grid[index] = this.grid[index] ? 0 : 1;
            this.render();
        }

        injectPulse(col, row, options = {}) {
            const radius = options.radius || 8;
            const thickness = options.thickness || 2;
            const density = options.density || 0.85;
            const cells = [];

            for (let dy = -radius - thickness; dy <= radius + thickness; dy++) {
                for (let dx = -radius - thickness; dx <= radius + thickness; dx++) {
                    const distance = Math.hypot(dx, dy);
                    if (distance < radius - thickness || distance > radius + thickness) {
                        continue;
                    }
                    if (Math.random() > density) {
                        continue;
                    }
                    cells.push([dx, dy]);
                }
            }

            this.stampPattern(cells, col, row, 1);
            this.render();
        }

        addGosperGun() {
            const safeCols = Math.max(1, this.cols - 40);
            const safeRows = Math.max(1, this.rows - 15);
            const startX = Math.floor(Math.random() * safeCols);
            const startY = Math.floor(Math.random() * safeRows);
            const flipX = Math.random() > 0.5 ? 1 : -1;
            const flipY = Math.random() > 0.5 ? 1 : -1;

            PRESETS.gosperGun.cells.forEach(([dx, dy]) => {
                const col = this.wrapCoord(startX + dx * flipX, this.cols);
                const row = this.wrapCoord(startY + dy * flipY, this.rows);
                this.grid[this.xyToIndex(col, row)] = 1;
            });
        }

        addSpecialOscillators() {
            const selection = Math.random() < 0.5 ? ["pulsar"] : ["pentadecathlon"];
            if (Math.random() < 0.5) {
                selection.push(Math.random() < 0.5 ? "pulsar" : "pentadecathlon");
            }

            selection.forEach((name) => {
                const preset = PRESETS[name];
                const originX = Math.floor(Math.random() * Math.max(1, this.cols - preset.width));
                const originY = Math.floor(Math.random() * Math.max(1, this.rows - preset.height));
                this.stampPattern(preset.cells, originX, originY, 1);
            });
        }

        expandStroke() {
            const totalExpandFrames = this.getExpandFrames();
            const interval = Math.max(2, Math.floor(totalExpandFrames / 2));
            const targetState = 100 + this.strokeRadius - 1;
            const nextGrid = this.createGrid();

            for (let row = 0; row < this.rows; row++) {
                for (let col = 0; col < this.cols; col++) {
                    const index = this.xyToIndex(col, row);
                    const state = this.grid[index];
                    if (state !== 0) {
                        nextGrid[index] = state;
                        continue;
                    }

                    const neighbors = [[0, -1], [0, 1], [-1, 0], [1, 0]];
                    let hasTargetNeighbor = false;

                    for (const [dx, dy] of neighbors) {
                        const nextCol = this.wrapCoord(col + dx, this.cols);
                        const nextRow = this.wrapCoord(row + dy, this.rows);
                        if (this.grid[this.xyToIndex(nextCol, nextRow)] === targetState) {
                            hasTargetNeighbor = true;
                            break;
                        }
                    }

                    const regularLayer = this.phaseTimer % interval === 0;
                    const probability = regularLayer ? 1 : 0.4;
                    nextGrid[index] = hasTargetNeighbor && Math.random() < probability
                        ? 100 + this.strokeRadius
                        : 0;
                }
            }

            this.grid = nextGrid;
            this.strokeRadius++;
            this.phaseTimer++;

            if (this.phaseTimer < totalExpandFrames) {
                return;
            }

            for (let index = 0; index < this.grid.length; index++) {
                if (this.grid[index] >= 100) {
                    this.grid[index] = this.getRenderState(this.grid[index], totalExpandFrames);
                }
            }

            this.addGosperGun();
            this.addGosperGun();
            this.addSpecialOscillators();
            this.currentPhase = "evolve";
            this.phaseTimer = 0;
        }

        getNextState(index, currentGrid) {
            const row = Math.floor(index / this.cols);
            const col = index % this.cols;
            const state = currentGrid[index];
            let activeNeighbors = 0;

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0) {
                        continue;
                    }

                    let nextCol = col + dx;
                    let nextRow = row + dy;
                    if (this.wrap) {
                        nextCol = this.wrapCoord(nextCol, this.cols);
                        nextRow = this.wrapCoord(nextRow, this.rows);
                    }

                    if (!this.inBounds(nextCol, nextRow)) {
                        continue;
                    }

                    if (currentGrid[this.xyToIndex(nextCol, nextRow)] === 1) {
                        activeNeighbors++;
                    }
                }
            }

            if (state === 0) {
                return activeNeighbors === 3 ? 1 : 0;
            }
            if (state === 1) {
                return activeNeighbors < 2 || activeNeighbors > 3 ? 2 : 1;
            }
            if (activeNeighbors === 3) {
                return 1;
            }

            const nextState = state + 1;
            return nextState >= this.trailStates ? 0 : nextState;
        }

        computeNextGeneration() {
            const current = this.grid;
            const next = this.buffer;

            for (let index = 0; index < current.length; index++) {
                next[index] = this.getNextState(index, current);
            }

            this.grid = next;
            this.buffer = current;
        }

        advanceShowcase() {
            const previousPhase = this.currentPhase;

            if (this.currentPhase === "hold_text") {
                this.snapshot();
                this.phaseTimer++;
                if (this.phaseTimer >= 2) {
                    this.currentPhase = "stroke_expand";
                    this.phaseTimer = 0;
                    this.strokeRadius = 1;
                }
            } else if (this.currentPhase === "stroke_expand") {
                this.snapshot();
                this.expandStroke();
            } else if (this.currentPhase === "evolve") {
                this.snapshot();
                this.computeNextGeneration();
                if (this.history.length >= this.evolveLimit) {
                    this.currentPhase = "reverse";
                }
                this.generation++;
            } else if (this.currentPhase === "reverse" && this.history.length > 0) {
                this.restoreState(this.history.pop(), false);
            } else {
                this.loadShowcaseWord(this.word);
                return;
            }

            this.emitPhaseChange(previousPhase, this.currentPhase);
        }

        screenToCell(clientX, clientY) {
            const rect = this.canvas.getBoundingClientRect();
            return {
                col: Math.floor((clientX - rect.left) / this.cellSize),
                row: Math.floor((clientY - rect.top) / this.cellSize)
            };
        }

        getCellColor(state) {
            if (state <= 0) {
                return null;
            }

            if (this.palette === "mono") {
                const lightness = 65 + ((state - 1) / Math.max(1, this.trailStates - 2)) * 30;
                const value = Math.max(125, Math.min(255, Math.round((lightness / 100) * 255)));
                return `rgb(${value}, ${value}, ${value})`;
            }

            if (this.palette === "amber") {
                const lightness = 45 + ((state - 1) / Math.max(1, this.trailStates - 2)) * 35;
                return `hsl(36, 100%, ${lightness}%)`;
            }

            const lightness = 55 + ((state - 1) / Math.max(1, this.trailStates - 2)) * 35;
            return `hsl(206, 100%, ${lightness}%)`;
        }

        render() {
            this.ctx.fillStyle = this.background;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            if (this.showGrid && this.cellSize >= 6) {
                this.ctx.strokeStyle = this.gridColor;
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                for (let col = 0; col <= this.cols; col++) {
                    this.ctx.moveTo(col * this.cellSize, 0);
                    this.ctx.lineTo(col * this.cellSize, this.canvas.height);
                }
                for (let row = 0; row <= this.rows; row++) {
                    this.ctx.moveTo(0, row * this.cellSize);
                    this.ctx.lineTo(this.canvas.width, row * this.cellSize);
                }
                this.ctx.stroke();
            }

            const expandFrames = this.getExpandFrames();
            for (let index = 0; index < this.grid.length; index++) {
                const renderState = this.getRenderState(this.grid[index], expandFrames);
                if (renderState <= 0) {
                    continue;
                }
                const col = index % this.cols;
                const row = Math.floor(index / this.cols);
                this.ctx.fillStyle = this.getCellColor(renderState);
                this.ctx.fillRect(
                    col * this.cellSize,
                    row * this.cellSize,
                    this.cellSize - 1,
                    this.cellSize - 1
                );
            }

            this.emitStats();
        }

        loop(timestamp) {
            if (!this.running) {
                this.frameHandle = 0;
                return;
            }

            if (!this.lastFrameTime || timestamp - this.lastFrameTime >= 1000 / this.fps) {
                this.stepForward();
                this.lastFrameTime = timestamp;
            }

            this.frameHandle = window.requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
        }
    }

    window.AutomataEngine = AutomataEngine;
})();
