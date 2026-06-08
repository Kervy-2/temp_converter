/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * THERMOCALC - TEMPERATURE CONVERTER - PERFORMANCE CONTROLLER
 * Comprehensive dynamic engine for real-time validation, conversion, 
 * state notifications, animations, and responsive interactions.
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- UI DOM ELEMENTS ---
  
  // Input fields
  const celsiusInput = document.getElementById('celsius-input');
  const fahrenheitInput = document.getElementById('fahrenheit-input');
  const kelvinInput = document.getElementById('kelvin-input');
  
  // Thermometer graphics
  const mercuryColumn = document.getElementById('mercury-column');
  const mercuryBulb = document.getElementById('mercury-bulb');
  const tempIndicatorText = document.getElementById('temp-indicator-text');
  const thermometerSvg = document.getElementById('thermometer-svg');

  // Interactive widgets
  const themeToggle = document.getElementById('theme-toggle');
  const sunIcon = document.getElementById('sun-icon');
  const moonIcon = document.getElementById('moon-icon');
  const resetBtn = document.getElementById('reset-btn');
  const stateBadge = document.getElementById('state-badge');
  const stateLabel = document.getElementById('state-label');
  const limitsWarning = document.getElementById('limits-warning');
  
  // Custom dialog
  const infoBtn = document.getElementById('info-btn');
  const infoDialog = document.getElementById('info-dialog');
  const closeDialog = document.getElementById('close-dialog');

  // Custom Toast elements
  const toast = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');

  // Formula display elements
  const calcCToF = document.getElementById('calc-c-to-f');
  const calcCToK = document.getElementById('calc-c-to-k');
  const calcFToC = document.getElementById('calc-f-to-c');
  const calcFToK = document.getElementById('calc-f-to-k');
  const calcKToC = document.getElementById('calc-k-to-c');
  const calcKToF = document.getElementById('calc-k-to-f');

  // Formula wrapper selector blocks
  const fcCelsius = document.getElementById('fc-celsius');
  const fcFahrenheit = document.getElementById('fc-fahrenheit');
  const fcKelvin = document.getElementById('fc-kelvin');

  // Landmark row blocks
  const rowAbsolute = document.getElementById('row-absolute');
  const rowFreezing = document.getElementById('row-freezing');
  const rowRoom = document.getElementById('row-room');
  const rowBody = document.getElementById('row-body');
  const rowBoiling = document.getElementById('row-boiling');

  // --- SYSTEM STATE & SAFEGUARD CONSTANTS ---

  const KELVIN_ABSOLUTE_ZERO = 0;
  const CELSIUS_ABSOLUTE_ZERO = -273.15;
  const FAHRENHEIT_ABSOLUTE_ZERO = -459.67;

  // History tracking for invalid state restoration (allows backspace and decimal points smoothly)
  let prevState = {
    celsius: "25",
    fahrenheit: "77",
    kelvin: "298.15"
  };

  // Debounce and duplicate hashing controls for the conversion history list
  let historySaveTimeout;
  let lastSavedHash = "";

  // --- CORE CONVERSION FUNCTIONS ---

  /**
   * Celsius to Fahrenheit Calculation
   * Formula: (C * 9/5) + 32
   */
  const convertCelsiusToFahrenheit = (c) => (c * 1.8) + 32;

  /**
   * Celsius to Kelvin Calculation
   * Formula: C + 273.15
   */
  const convertCelsiusToKelvin = (c) => c + 273.15;

  /**
   * Fahrenheit to Celsius Calculation
   * Formula: (F - 32) * 5/9
   */
  const convertFahrenheitToCelsius = (f) => (f - 32) * 5 / 9;

  /**
   * Fahrenheit to Kelvin Calculation
   * Formula: (F - 32) * 5/9 + 273.15
   */
  const convertFahrenheitToKelvin = (f) => ((f - 32) * 5 / 9) + 273.15;

  /**
   * Kelvin to Celsius Calculation
   * Formula: K - 273.15
   */
  const convertKelvinToCelsius = (k) => k - 273.15;

  /**
   * Kelvin to Fahrenheit Calculation
   * Formula: (K - 273.15) * 9/5 + 32
   */
  const convertKelvinToFahrenheit = (k) => ((k - 273.15) * 1.8) + 32;

  // --- FORMATTING UTILITY ---

  /**
   * Formats numbers to clean, readable representations
   * Avoids trailing decimal zeroes and caps high precision fractional floats.
   */
  function formatValue(value) {
    if (isNaN(value) || value === null) return "";
    if (Number.isInteger(value)) return value.toString();
    
    // We display up to 4 decimals max, and use Number() to drop unnecessary trailing zeros
    const rounded = Number(value.toFixed(4));
    return rounded.toString();
  }

  // --- TEMPERATURE RANGE STYLES MATRIX ---

  /**
   * Categorizes temperatures, updates SVG properties, state indicators, 
   * backgrounds, and sets thermometer mercury levels.
   */
  function updateVisuals(celsiusVal) {
    // Determine bounds and validate absolute values
    const isBelowZero = (celsiusVal < CELSIUS_ABSOLUTE_ZERO || isNaN(celsiusVal));
    
    if (isBelowZero) {
      limitsWarning.classList.remove('hidden');
    } else {
      limitsWarning.classList.add('hidden');
    }

    let state = "Warm"; // Default State
    
    if (celsiusVal <= 0) {
      state = "Freezing";
    } else if (celsiusVal > 0 && celsiusVal <= 15) {
      state = "Cold";
    } else if (celsiusVal > 15 && celsiusVal <= 30) {
      state = "Warm";
    } else if (celsiusVal > 30 && celsiusVal <= 45) {
      state = "Hot";
    } else if (celsiusVal > 45) {
      state = "Extreme Heat";
    }

    // Set document theme colors mapped to specific state accents
    const root = document.documentElement;
    root.style.setProperty('--current-accent', `var(--state-${state === "Extreme Heat" ? "extreme" : state.toLowerCase()})`);
    root.style.setProperty('--current-accent-bg', `var(--state-${state === "Extreme Heat" ? "extreme" : state.toLowerCase()}-bg)`);

    // Update Live State badge label
    stateLabel.textContent = state;

    // Pulse/shiver interactive animation states on SVG thermometer
    thermometerSvg.classList.remove('effect-shiver', 'effect-heat-pulse');
    if (state === "Freezing") {
      thermometerSvg.classList.add('effect-shiver');
    } else if (state === "Extreme Heat") {
      thermometerSvg.classList.add('effect-heat-pulse');
    }

    // Set SVG thermometer mercury level
    // Maps range [-40C to 100C] into height [0px to 175px]
    const minC = -30;
    const maxC = 110;
    const boundedC = Math.min(maxC, Math.max(minC, isNaN(celsiusVal) ? 25 : celsiusVal));
    const rangePercentage = (boundedC - minC) / (maxC - minC);
    
    const maxMercuryHeight = 175; // exact tube travel range
    const targetHeight = Math.max(2, rangePercentage * maxMercuryHeight);
    const targetY = 200 - targetHeight;

    mercuryColumn.setAttribute('height', targetHeight);
    mercuryColumn.setAttribute('y', targetY);

    // Update mercury readout label
    tempIndicatorText.textContent = isNaN(celsiusVal) ? '---' : `${formatValue(celsiusVal)} °C`;

    // Highlight landmarks row depending on closest margin matches
    document.querySelectorAll('#landmarks-body tr').forEach(row => row.classList.remove('bg-black/10', 'text-slate-900', 'dark:text-white', 'font-bold'));
    
    if (!isNaN(celsiusVal)) {
      if (celsiusVal <= -136) {
        rowAbsolute.classList.add('bg-blue-500/10', 'text-slate-900', 'dark:text-white', 'font-bold');
      } else if (celsiusVal > -136 && celsiusVal <= 10) {
        rowFreezing.classList.add('bg-cyan-500/10', 'text-slate-900', 'dark:text-white', 'font-bold');
      } else if (celsiusVal > 10 && celsiusVal <= 28) {
        rowRoom.classList.add('bg-amber-500/10', 'text-slate-900', 'dark:text-white', 'font-bold');
      } else if (celsiusVal > 28 && celsiusVal <= 68) {
        rowBody.classList.add('bg-orange-500/10', 'text-slate-900', 'dark:text-white', 'font-bold');
      } else if (celsiusVal > 68) {
        rowBoiling.classList.add('bg-rose-500/10', 'text-slate-900', 'dark:text-white', 'font-bold');
      }
    }
  }

  // --- DYNAMIC FORMULA SYNTAX HIGHLIGHT ---

  /**
   * Refreshes dynamic parameters in formulas step equations with formatted variables.
   * Highlights core card based on user interactions.
   */
  function updateFormulas(cVal, fVal, kVal, activeSpecifier) {
    // Parse valid floats or fallback to defaults for equation displays
    const c = isNaN(cVal) ? 0 : cVal;
    const f = isNaN(fVal) ? 32 : fVal;
    const k = isNaN(kVal) ? 273.15 : kVal;

    // Formatting formulas parameters
    const cStr = formatValue(c);
    const fStr = formatValue(f);
    const kStr = formatValue(k);

    // Equation updates
    calcCToF.textContent = `( ${cStr} °C × 1.8 ) + 32 = ${formatValue(convertCelsiusToFahrenheit(c))} °F`;
    calcCToK.textContent = `${cStr} °C + 273.15 = ${formatValue(convertCelsiusToKelvin(c))} K`;
    
    calcFToC.textContent = `( ${fStr} °F − 32 ) × 5/9 = ${formatValue(convertFahrenheitToCelsius(f))} °C`;
    calcFToK.textContent = `( ( ${fStr} °F − 32 ) × 0.555… ) + 273.15 = ${formatValue(convertFahrenheitToKelvin(f))} K`;

    calcKToC.textContent = `${kStr} K − 273.15 = ${formatValue(convertKelvinToCelsius(k))} °C`;
    calcKToF.textContent = `( ( ${kStr} K − 273.15 ) × 1.8 ) + 32 = ${formatValue(convertKelvinToFahrenheit(k))} °F`;

    // Visual focus state management based on user active unit
    fcCelsius.classList.remove('active', 'opacity-90', 'scale-[0.99]');
    fcFahrenheit.classList.remove('active', 'opacity-90', 'scale-[0.99]');
    fcKelvin.classList.remove('active', 'opacity-90', 'scale-[0.99]');

    if (activeSpecifier === 'CELSIUS') {
      fcCelsius.classList.add('active');
      fcFahrenheit.classList.add('opacity-40', 'scale-[0.98]');
      fcKelvin.classList.add('opacity-40', 'scale-[0.98]');
    } else if (activeSpecifier === 'FAHRENHEIT') {
      fcFahrenheit.classList.add('active');
      fcCelsius.classList.add('opacity-40', 'scale-[0.98]');
      fcKelvin.classList.add('opacity-40', 'scale-[0.98]');
    } else if (activeSpecifier === 'KELVIN') {
      fcKelvin.classList.add('active');
      fcCelsius.classList.add('opacity-40', 'scale-[0.98]');
      fcFahrenheit.classList.add('opacity-40', 'scale-[0.98]');
    }
  }

  // --- BIDIRECTIONAL CONVERTER AND SANITIZER LOGIC ---

  /**
   * Sanitizes typed inputs, validates bounds, implements bidirectional updates
   * on non-focused fields to safeguard numeric cursor placements.
   */
  function handleInputLogic(inputElement, unitSpecifier) {
    let rawVal = inputElement.value;

    // Strict numerical pattern filter
    const decimalCount = (rawVal.match(/\./g) || []).length;
    const minusCount = (rawVal.match(/-/g) || []).length;

    // Validate characters: Allows a negative sign only as first index, and single decimal point
    const isValidInputCharPattern = /^[0-9.-]*$/.test(rawVal);
    const isValidSemanticStructure = 
      !(decimalCount > 1 || minusCount > 1 || (minusCount === 1 && rawVal.indexOf('-') !== 0));

    if (!isValidInputCharPattern || !isValidSemanticStructure) {
      // Revert to historical state immediately
      inputElement.value = prevState[unitSpecifier.toLowerCase()];
      return;
    }

    // Save state for next character check
    prevState[unitSpecifier.toLowerCase()] = rawVal;

    // Handle empty case gracefully without zero defaults (gives nice feedback)
    if (rawVal === "" || rawVal === "-") {
      updateVisuals(0);
      updateFormulas(0, 32, 273.15, unitSpecifier);
      
      // Clear secondary non-focused inputs
      if (unitSpecifier !== 'CELSIUS') celsiusInput.value = "";
      if (unitSpecifier !== 'FAHRENHEIT') fahrenheitInput.value = "";
      if (unitSpecifier !== 'KELVIN') kelvinInput.value = "";
      return;
    }

    const numericalVal = parseFloat(rawVal);
    if (isNaN(numericalVal)) return;

    let cVal, fVal, kVal;

    // Recalculations based on active scope
    if (unitSpecifier === 'CELSIUS') {
      cVal = numericalVal;
      
      // Hard cap protection for absolute thermophysics threshold
      if (cVal < CELSIUS_ABSOLUTE_ZERO) {
        cVal = CELSIUS_ABSOLUTE_ZERO;
        inputElement.value = formatValue(CELSIUS_ABSOLUTE_ZERO);
        showToast("Boundary Reached: Absolute Zero -273.15 °C is the physical limit.", "warning");
      }
      
      fVal = convertCelsiusToFahrenheit(cVal);
      kVal = convertCelsiusToKelvin(cVal);

      // Instantly refresh other inputs preserving user focused cursors
      fahrenheitInput.value = formatValue(fVal);
      kelvinInput.value = formatValue(kVal);

    } else if (unitSpecifier === 'FAHRENHEIT') {
      fVal = numericalVal;
      
      if (fVal < FAHRENHEIT_ABSOLUTE_ZERO) {
        fVal = FAHRENHEIT_ABSOLUTE_ZERO;
        inputElement.value = formatValue(FAHRENHEIT_ABSOLUTE_ZERO);
        showToast("Boundary Reached: Absolute Zero -459.67 °F is the physical limit.", "warning");
      }
      
      cVal = convertFahrenheitToCelsius(fVal);
      kVal = convertFahrenheitToKelvin(fVal);

      celsiusInput.value = formatValue(cVal);
      kelvinInput.value = formatValue(kVal);

    } else if (unitSpecifier === 'KELVIN') {
      kVal = numericalVal;
      
      if (kVal < KELVIN_ABSOLUTE_ZERO) {
        kVal = KELVIN_ABSOLUTE_ZERO;
        inputElement.value = formatValue(KELVIN_ABSOLUTE_ZERO);
        showToast("Boundary Reached: Absolute Zero 0 K is the physical limit.", "warning");
      }
      
      cVal = convertKelvinToCelsius(kVal);
      fVal = convertKelvinToFahrenheit(kVal);

      celsiusInput.value = formatValue(cVal);
      fahrenheitInput.value = formatValue(fVal);
    }

    // Save final validated strings for system restorer
    prevState.celsius = celsiusInput.value;
    prevState.fahrenheit = fahrenheitInput.value;
    prevState.kelvin = kelvinInput.value;

    // Dynamic graphic adjustments
    updateVisuals(cVal);
    updateFormulas(cVal, fVal, kVal, unitSpecifier);

    // Debounce logging target to historical database to prevent over-spamming while typing
    clearTimeout(historySaveTimeout);
    historySaveTimeout = setTimeout(() => {
      let srcAbbr = 'C';
      if (unitSpecifier === 'FAHRENHEIT') srcAbbr = 'F';
      if (unitSpecifier === 'KELVIN') srcAbbr = 'K';
      logToHistory(cVal, fVal, kVal, srcAbbr);
    }, 1200);
  }

  // Bind Input Change triggers safely to separate threads
  celsiusInput.addEventListener('input', () => handleInputLogic(celsiusInput, 'CELSIUS'));
  fahrenheitInput.addEventListener('input', () => handleInputLogic(fahrenheitInput, 'FAHRENHEIT'));
  kelvinInput.addEventListener('input', () => handleInputLogic(kelvinInput, 'KELVIN'));

  // Highlight active cards when user tabs into inputs
  celsiusInput.addEventListener('focus', () => updateFormulas(parseFloat(celsiusInput.value), parseFloat(fahrenheitInput.value), parseFloat(kelvinInput.value), 'CELSIUS'));
  fahrenheitInput.addEventListener('focus', () => updateFormulas(parseFloat(celsiusInput.value), parseFloat(fahrenheitInput.value), parseFloat(kelvinInput.value), 'FAHRENHEIT'));
  kelvinInput.addEventListener('focus', () => updateFormulas(parseFloat(celsiusInput.value), parseFloat(fahrenheitInput.value), parseFloat(kelvinInput.value), 'KELVIN'));

  // --- CONVERSION HISTORY ENGINE ---

  const historyEmpty = document.getElementById('history-empty');
  const historyListContainer = document.getElementById('history-list');
  const clearHistoryBtn = document.getElementById('clear-history-btn');

  function getHistoryFromStorage() {
    try {
      const stored = localStorage.getItem('temp_conversion_history');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistoryToStorage(history) {
    try {
      localStorage.setItem('temp_conversion_history', JSON.stringify(history));
    } catch (e) {
      // Ignore
    }
  }

  function logToHistory(c, f, k, source) {
    if (isNaN(c) || isNaN(f) || isNaN(k)) return;

    const formattedC = formatValue(c);
    const formattedF = formatValue(f);
    const formattedK = formatValue(k);

    // Create a unique hash for this state to prevent duplicate consecutive records
    const stateHash = `${formattedC}_${formattedF}_${formattedK}`;
    if (stateHash === lastSavedHash) return;
    lastSavedHash = stateHash;

    const historyItem = {
      id: Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      source: source,
      cValue: formattedC,
      fValue: formattedF,
      kValue: formattedK
    };

    let historyList = getHistoryFromStorage();
    historyList.unshift(historyItem);
    
    // Cap at 5 inputs
    if (historyList.length > 5) {
      historyList = historyList.slice(0, 5);
    }

    saveHistoryToStorage(historyList);
    renderHistory();
  }

  function renderHistory() {
    const list = getHistoryFromStorage();

    if (list.length === 0) {
      historyEmpty.classList.remove('hidden');
      historyListContainer.classList.add('hidden');
      historyListContainer.innerHTML = '';
      return;
    }

    historyEmpty.classList.add('hidden');
    historyListContainer.classList.remove('hidden');
    historyListContainer.innerHTML = '';

    list.forEach(item => {
      const row = document.createElement('div');
      row.className = "flex items-center justify-between p-3 transition-colors hover:bg-slate-500/10 cursor-pointer group/item select-none";
      row.title = "Click to restore these values";
      
      let badgeStyle = "bg-emerald-500/10 text-emerald-500";
      const c = parseFloat(item.cValue);
      if (!isNaN(c)) {
        if (c <= 0) badgeStyle = "bg-blue-500/10 text-blue-500";
        else if (c <= 15) badgeStyle = "bg-sky-500/10 text-sky-500";
        else if (c <= 28) badgeStyle = "bg-emerald-500/10 text-emerald-500";
        else if (c <= 40) badgeStyle = "bg-amber-500/10 text-amber-500";
        else badgeStyle = "bg-rose-500/10 text-rose-500";
      }

      let badgeLabel = "°C";
      if (item.source === 'F') badgeLabel = "°F";
      if (item.source === 'K') badgeLabel = "K";

      const sourceValue = item.source === 'C' ? item.cValue : (item.source === 'F' ? item.fValue : item.kValue);

      row.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${badgeStyle}">
            ${sourceValue}${badgeLabel}
          </span>
          <span class="text-[10px] text-slate-400 select-none">➔</span>
          <span class="font-mono-custom text-slate-600 dark:text-slate-300 tracking-tight text-[11px]">
            ${item.source === 'C' ? `${item.fValue}°F | ${item.kValue}K` : (item.source === 'F' ? `${item.cValue}°C | ${item.kValue}K` : `${item.cValue}°C | ${item.fValue}°F`)}
          </span>
        </div>
        <div class="flex items-center gap-1.5 opacity-0 group-hover/item:opacity-100 transition-opacity">
          <span class="text-[9px] font-mono-custom text-slate-400 select-none">${item.timestamp}</span>
          <button class="copy-history-btn p-1 rounded hover:bg-slate-500/10 text-slate-400 hover:text-blue-500 cursor-pointer bg-transparent border-none outline-none" title="Copy values tuple">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
            </svg>
          </button>
        </div>
      `;

      // Set restore state when the history row is clicked
      row.addEventListener('click', (e) => {
        if (e.target.closest('.copy-history-btn')) return;
        
        celsiusInput.value = item.cValue;
        fahrenheitInput.value = item.fValue;
        kelvinInput.value = item.kValue;

        prevState = {
          celsius: item.cValue,
          fahrenheit: item.fValue,
          kelvin: item.kValue
        };

        const parsedC = parseFloat(item.cValue);
        updateVisuals(parsedC);
        updateFormulas(parsedC, parseFloat(item.fValue), parseFloat(item.kValue), item.source === 'C' ? 'CELSIUS' : (item.source === 'F' ? 'FAHRENHEIT' : 'KELVIN'));
        showToast("Restored template state from history log.");
      });

      // Individual copy button inside the history list item
      row.querySelector('.copy-history-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const copyText = `${item.cValue}°C = ${item.fValue}°F = ${item.kValue}K`;
        navigator.clipboard.writeText(copyText)
          .then(() => showToast("Copied historical entry: " + copyText))
          .catch(() => showToast("Failed to copy entry", "warning"));
      });

      historyListContainer.appendChild(row);
    });
  }

  // Clear All history listener
  clearHistoryBtn.addEventListener('click', () => {
    saveHistoryToStorage([]);
    lastSavedHash = "";
    renderHistory();
    showToast("Cleared conversion history records.");
  });

  // --- INITIAL RESET ENGINE ---

  /**
   * Safe clean initialization restore state
   */
  function initializeDefaultState() {
    celsiusInput.value = "25";
    fahrenheitInput.value = "77";
    kelvinInput.value = "298.15";
    
    prevState = {
      celsius: "25",
      fahrenheit: "77",
      kelvin: "298.15"
    };

    updateVisuals(25);
    updateFormulas(25, 77, 298.15, 'CELSIUS');
  }

  // Clear button click listener
  resetBtn.addEventListener('click', () => {
    celsiusInput.value = "";
    fahrenheitInput.value = "";
    kelvinInput.value = "";
    prevState = { celsius: "", fahrenheit: "", kelvin: "" };
    updateVisuals(0);
    updateFormulas(0, 32, 273.15, 'CELSIUS');
    showToast("Calculator reset successfully. Enter any values to start.");
  });

  // --- APPEARANCE MANAGER (DARK / LIGHT THEME) ---

  /**
   * Syncs and toggles class selectors between sunset palettes and daybreak styling.
   */
  function initializeSystemAppearance() {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const savedTheme = localStorage.getItem('theme');

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add('dark');
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    } else {
      document.documentElement.classList.remove('dark');
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    }
  }

  // Appearance toggle click listener
  themeToggle.addEventListener('click', () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    if (isDarkNow) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
      showToast("Glow Theme preset shifted to Light Mode Theme.");
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
      showToast("Glow Theme preset shifted to Dark Mode Theme.");
    }
  });

  // --- CLIPBOARD WRITER AND SUCCESS NOTIFIER ---

  /**
   * Safe navigator system copying wrapper. Fallback to selection overlay on restriction.
   */
  function handleCopyAction(targetField, elementRef, label) {
    const copyValue = targetField.value;
    
    if (!copyValue) {
      showToast("Error: No numeric value available to transfer.", "warning");
      return;
    }

    navigator.clipboard.writeText(copyValue)
      .then(() => {
        showToast(`Dynamic Clipboard: Captured ${copyValue} ${label} successfully.`);
        
        // Dynamic press bounce icon flare interaction
        elementRef.classList.add('text-green-500', 'scale-[1.15]');
        setTimeout(() => {
          elementRef.classList.remove('text-green-500', 'scale-[1.15]');
        }, 1000);
      })
      .catch((err) => {
        // Fallback for strict browser frame restricts
        console.warn('System Clipboard error, applying alternative trigger: ', err);
        targetField.select();
        document.execCommand('copy');
        showToast(`Clipboard trigger succeeded for ${copyValue} ${label}.`);
      });
  }

  // Register copy action click triggers
  document.getElementById('copy-celsius').addEventListener('click', (e) => {
    handleCopyAction(celsiusInput, e.currentTarget, '°C');
  });
  document.getElementById('copy-fahrenheit').addEventListener('click', (e) => {
    handleCopyAction(fahrenheitInput, e.currentTarget, '°F');
  });
  document.getElementById('copy-kelvin').addEventListener('click', (e) => {
    handleCopyAction(kelvinInput, e.currentTarget, 'K');
  });

  // --- COMPACT TOAST NOTIFICATION ---

  let toastTracker;
  /**
   * Slides, details and dismisses systemic floating status overlays gracefully.
   */
  function showToast(phrase, preset = "success") {
    clearTimeout(toastTracker);
    
    // Set text
    toastMessage.textContent = phrase;
    
    // Set preset colors and SVG shapes
    if (preset === 'warning') {
      toast.className = "toast text-sm translate-y-10 font-semibold show bg-amber-500 dark:bg-amber-500 dark:text-slate-900 border border-amber-600/20";
      toastIcon.innerHTML = `
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
      `;
    } else {
      toast.className = "toast text-sm translate-y-10 font-medium show";
      // Success Check icon
      toastIcon.innerHTML = `
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      `;
    }

    toastTracker = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  // --- INFORMATION DIALOG MANAGER (ACCESSIAN COMPLIANCE) ---

  infoBtn.addEventListener('click', () => {
    infoDialog.showModal();
    infoDialog.classList.add('scale-100', 'opacity-100');
  });

  closeDialog.addEventListener('click', () => {
    infoDialog.close();
  });

  // Outer click helper dismisses dialog comfortably 
  infoDialog.addEventListener('click', (event) => {
    const layoutBox = infoDialog.getBoundingClientRect();
    if (
      event.clientX < layoutBox.left ||
      event.clientX > layoutBox.right ||
      event.clientY < layoutBox.top ||
      event.clientY > layoutBox.bottom
    ) {
      infoDialog.close();
    }
  });

  // START APPLICATION CONTROLS
  initializeSystemAppearance();
  initializeDefaultState();
  renderHistory();

});
