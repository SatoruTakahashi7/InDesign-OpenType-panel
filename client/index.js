(function () {
  "use strict";

  var AUTO_STORAGE_KEY = "proportionalMetrics.autoMode";
  var POLL_INTERVAL_MS = 350;
  var TOOLTIP_DELAY_MS = 550;
  var COLLAPSED_HEIGHT = 32;
  var MAX_EXPANDED_HEIGHT = 248;
  var MINIMUM_WIDTH = 210;
  var THEME_EVENT = "com.adobe.csxs.events.ThemeColorChanged";
  var FLYOUT_EVENT = "com.adobe.csxs.events.flyoutMenuClicked";

  var autoButton = document.getElementById("autoButton");
  var metricsCheckbox = document.getElementById("metricsCheckbox");
  var optionsToggle = document.getElementById("optionsToggle");
  var optionsPanel = document.getElementById("openTypeOptions");
  var figureStyle = document.getElementById("figureStyle");
  var openTypePosition = document.getElementById("openTypePosition");
  var featureButtons = document.querySelectorAll(".feature-button");
  var optionCheckboxes = document.querySelectorAll(".option-checks input[data-property]");
  var featureTooltip = document.getElementById("featureTooltip");

  var autoMode = readBooleanSetting(AUTO_STORAGE_KEY, true);
  var optionsShown = false;
  var requestInFlight = false;
  var panelAvailable = false;
  var hostReady = false;
  var bootstrapInFlight = false;
  var tooltipTimer = 0;
  var tooltipTarget = null;

  function evalHost(script, callback) {
    if (!window.__adobe_cep__ || !window.__adobe_cep__.evalScript) {
      callback("EvalScript error.");
      return;
    }
    window.__adobe_cep__.evalScript(script, callback);
  }

  function readBooleanSetting(key, defaultValue) {
    try {
      var saved = localStorage.getItem(key);
      return saved === null ? defaultValue : saved === "true";
    } catch (_error) {
      return defaultValue;
    }
  }

  function saveBooleanSetting(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (_error) {
      // 保存できなくても、現在のセッションでは動作を続ける。
    }
  }

  function bootstrapHost() {
    var extensionPath;
    var jsxPath;
    var script;

    if (bootstrapInFlight) {
      return;
    }

    bootstrapInFlight = true;

    try {
      extensionPath = decodeURI(window.__adobe_cep__.getSystemPath("extension"));
      jsxPath = extensionPath.replace(/\/$/, "") + "/host/index.jsx";
      script = "$.evalFile(new File(" + JSON.stringify(jsxPath) + "));"
        + "(typeof $._PMPanel !== 'undefined' && $._PMPanel.getState ? 'ok' : 'error');";
    } catch (_error) {
      bootstrapInFlight = false;
      hostReady = false;
      return;
    }

    evalHost(script, function (result) {
      bootstrapInFlight = false;
      hostReady = result === "ok";
      if (hostReady) {
        refreshState();
      }
    });
  }

  function refreshState() {
    if (!hostReady) {
      bootstrapHost();
      return;
    }

    if (requestInFlight) {
      return;
    }

    requestInFlight = true;
    evalHost("$._PMPanel.getState(" + (autoMode ? "true" : "false") + ")", function (result) {
      requestInFlight = false;

      if (!result || result === "EvalScript error.") {
        hostReady = false;
        panelAvailable = false;
        renderUnavailable();
        return;
      }

      renderState(parseState(result));
    });
  }

  function parseState(result) {
    var parts = String(result).split("|");
    return {
      status: parts[0],
      metrics: parts[1],
      kerning: parts[2],
      features: parseFeatureStates(parts[3]),
      figureStyle: parts[4],
      position: parts[5],
      message: parts.slice(6).join("|")
    };
  }

  function parseFeatureStates(encoded) {
    var values = {};
    var entries;
    var index;
    var pair;

    if (!encoded) {
      return values;
    }

    entries = encoded.split(",");
    for (index = 0; index < entries.length; index += 1) {
      pair = entries[index].split(":");
      if (pair.length === 2) {
        values[pair[0]] = pair[1];
      }
    }

    return values;
  }

  function renderState(state) {
    panelAvailable = state.status === "ok";
    setOpenTypeControlsEnabled(panelAvailable);
    metricsCheckbox.indeterminate = false;

    if (!panelAvailable) {
      renderUnavailable();
      return;
    }

    metricsCheckbox.indeterminate = state.metrics === "mixed";
    metricsCheckbox.checked = state.metrics === "on";
    metricsCheckbox.title = state.metrics === "mixed"
      ? "選択範囲内で設定が混在しています"
      : (state.metrics === "on"
        ? "プロポーショナルメトリクス：オン"
        : "プロポーショナルメトリクス：オフ");

    if (optionsShown) {
      renderOpenTypeOptions(state);
    }
  }

  function renderUnavailable() {
    metricsCheckbox.checked = false;
    metricsCheckbox.indeterminate = false;
    metricsCheckbox.disabled = true;
    metricsCheckbox.title = "文字を選択するか、テキストカーソルを置いてください";
    setOpenTypeControlsEnabled(false);
  }

  function renderOpenTypeOptions(state) {
    var index;
    var button;
    var property;
    var value;
    var checkbox;

    setSelectValue(figureStyle, state.figureStyle);
    setSelectValue(openTypePosition, state.position);

    for (index = 0; index < featureButtons.length; index += 1) {
      button = featureButtons[index];
      property = button.getAttribute("data-property");
      value = state.features[property];
      button.classList.toggle("active", value === "on");
      button.classList.toggle("mixed", value === "mixed");
      button.setAttribute("aria-pressed", value === "on" ? "true" : "false");
    }

    for (index = 0; index < optionCheckboxes.length; index += 1) {
      checkbox = optionCheckboxes[index];
      property = checkbox.getAttribute("data-property");
      value = state.features[property];
      checkbox.indeterminate = value === "mixed";
      checkbox.checked = value === "on";
    }
  }

  function setSelectValue(select, value) {
    if (!value || value === "mixed") {
      select.selectedIndex = -1;
      select.title = "選択範囲内で設定が混在しています";
      return;
    }

    select.value = value;
    select.title = "";
  }

  function setOpenTypeControlsEnabled(enabled) {
    var index;

    metricsCheckbox.disabled = !enabled;
    figureStyle.disabled = !enabled;
    openTypePosition.disabled = !enabled;

    for (index = 0; index < featureButtons.length; index += 1) {
      featureButtons[index].disabled = !enabled;
    }

    for (index = 0; index < optionCheckboxes.length; index += 1) {
      optionCheckboxes[index].disabled = !enabled;
    }
  }

  function handleAutoClick() {
    autoMode = !autoMode;
    saveBooleanSetting(AUTO_STORAGE_KEY, autoMode);
    renderAutoButton();
    refreshState();
  }

  function handleManualMetricsChange() {
    if (!panelAvailable || requestInFlight) {
      refreshState();
      return;
    }

    if (autoMode) {
      autoMode = false;
      saveBooleanSetting(AUTO_STORAGE_KEY, autoMode);
      renderAutoButton();
    }

    callHostSetter(
      "$._PMPanel.setProportional(" + (metricsCheckbox.checked ? "true" : "false") + ")"
    );
  }

  function handleFeatureButtonClick(event) {
    hideFeatureTooltip();

    var button = event.currentTarget;
    var property = button.getAttribute("data-property");
    var desired = !button.classList.contains("active");

    callHostSetter(
      "$._PMPanel.setBooleanProperty("
        + JSON.stringify(property)
        + ","
        + (desired ? "true" : "false")
        + ")"
    );
  }

  function scheduleFeatureTooltip(event) {
    var target = event.currentTarget;

    cancelFeatureTooltip();
    tooltipTarget = target;
    tooltipTimer = window.setTimeout(function () {
      showFeatureTooltip(target);
    }, event.type === "focus" ? 0 : TOOLTIP_DELAY_MS);
  }

  function cancelFeatureTooltip() {
    if (tooltipTimer) {
      window.clearTimeout(tooltipTimer);
      tooltipTimer = 0;
    }
  }

  function hideFeatureTooltip() {
    cancelFeatureTooltip();
    tooltipTarget = null;
    featureTooltip.hidden = true;
  }

  function showFeatureTooltip(target) {
    var label;
    var targetRect;
    var tooltipRect;
    var left;
    var top;
    var gap = 5;
    var edge = 4;

    if (!target || target !== tooltipTarget || target.disabled) {
      return;
    }

    label = target.getAttribute("data-tooltip");
    if (!label) {
      return;
    }

    featureTooltip.textContent = label;
    featureTooltip.hidden = false;
    featureTooltip.style.left = "0px";
    featureTooltip.style.top = "0px";

    targetRect = target.getBoundingClientRect();
    tooltipRect = featureTooltip.getBoundingClientRect();
    left = targetRect.left + ((targetRect.width - tooltipRect.width) / 2);
    left = Math.max(edge, Math.min(left, window.innerWidth - tooltipRect.width - edge));
    top = targetRect.top - tooltipRect.height - gap;

    featureTooltip.style.left = Math.round(left) + "px";
    featureTooltip.style.top = Math.max(edge, Math.round(top)) + "px";
    tooltipTimer = 0;
  }

  function handleOptionCheckboxChange(event) {
    var checkbox = event.currentTarget;
    var property = checkbox.getAttribute("data-property");

    callHostSetter(
      "$._PMPanel.setBooleanProperty("
        + JSON.stringify(property)
        + ","
        + (checkbox.checked ? "true" : "false")
        + ")"
    );
  }

  function handleFigureStyleChange() {
    callHostSetter(
      "$._PMPanel.setEnumProperty('figureStyle'," + JSON.stringify(figureStyle.value) + ")"
    );
  }

  function handlePositionChange() {
    callHostSetter(
      "$._PMPanel.setEnumProperty('position'," + JSON.stringify(openTypePosition.value) + ")"
    );
  }

  function callHostSetter(script) {
    if (!hostReady || !panelAvailable || requestInFlight) {
      refreshState();
      return;
    }

    requestInFlight = true;
    evalHost(script, function (result) {
      requestInFlight = false;
      if (result === "EvalScript error.") {
        hostReady = false;
      }
      refreshState();
    });
  }

  function renderAutoButton() {
    autoButton.setAttribute("aria-pressed", String(autoMode));
    autoButton.title = autoMode
      ? "自動連動オン：クリックすると手動モードになります"
      : "自動連動オフ：クリックするとカーニング「メトリクス」に連動します";
  }

  function configureFlyoutMenu() {
    var label = optionsShown ? "オプションを隠す" : "オプションを表示";
    var menu = '<Menu><MenuItem Id="toggleOptions" Label="'
      + label
      + '" Enabled="true" Checked="false"/></Menu>';

    if (window.__adobe_cep__ && window.__adobe_cep__.invokeSync) {
      window.__adobe_cep__.invokeSync("setPanelFlyoutMenu", menu);
    }
  }

  function handleFlyoutMenu(event) {
    var data = event && event.data ? event.data : {};

    if (typeof data === "string") {
      try {
        data = JSON.parse(data);
      } catch (_error) {
        data = {};
      }
    }

    if (data.menuId === "toggleOptions") {
      setOptionsShown(!optionsShown, true);
    }
  }

  function handleOptionsToggle() {
    setOptionsShown(!optionsShown, true);
  }

  function setOptionsShown(visible, requestResize) {
    optionsShown = visible;
    optionsPanel.hidden = !optionsShown;
    optionsToggle.setAttribute("aria-expanded", String(optionsShown));
    optionsToggle.title = optionsShown ? "オプションを隠す" : "オプションを表示";
    configureFlyoutMenu();
    if (requestResize) {
      resizePanel();
    }
    refreshState();
  }

  function resizePanel() {
    var height = getDesiredPanelHeight();
    var width = Math.max(document.documentElement.clientWidth || 0, MINIMUM_WIDTH);

    if (!window.__adobe_cep__ || !window.__adobe_cep__.resizeContent) {
      return;
    }

    window.__adobe_cep__.resizeContent(width, height);
  }

  function getDesiredPanelHeight() {
    var contentHeight;

    if (!optionsShown) {
      return COLLAPSED_HEIGHT;
    }

    contentHeight = document.querySelector(".panel").scrollHeight + 2;
    return Math.min(MAX_EXPANDED_HEIGHT, Math.max(COLLAPSED_HEIGHT, contentHeight));
  }

  function applyHostTheme() {
    var environment;
    var skin;
    var background;
    var accent;
    var brightness;
    var text;
    var control;
    var border;

    try {
      environment = JSON.parse(window.__adobe_cep__.getHostEnvironment());
      skin = environment.appSkinInfo;
      background = getColor(skin.panelBackgroundColorSRGB)
        || getColor(skin.panelBackgroundColor);
      accent = getColor(skin.systemHighlightColor);

      if (!background) {
        return;
      }

      brightness = getBrightness(background);
      text = brightness >= 150
        ? { red: 35, green: 35, blue: 35 }
        : { red: 238, green: 238, blue: 238 };
      control = shiftColor(background, brightness >= 150 ? -10 : 18);
      border = shiftColor(background, brightness >= 150 ? -48 : 54);

      setThemeProperty("--host-background", toCssColor(background));
      setThemeProperty("--host-text", toCssColor(text));
      setThemeProperty("--host-control-background", toCssColor(control));
      setThemeProperty("--host-border", toCssColor(border));
      setThemeProperty("--host-accent", toCssColor(accent || { red: 20, green: 115, blue: 230 }));
      setThemeProperty("--host-accent-text", getBrightness(accent) >= 165 ? "#222" : "#fff");

      if (skin.baseFontFamily) {
        setThemeProperty("--host-font-family", '"' + skin.baseFontFamily + '", sans-serif');
      }
    } catch (_error) {
      // CEP環境情報を取得できない場合は、CSSの初期値を使用する。
    }
  }

  function getColor(value) {
    var color = value && value.color ? value.color : value;
    if (!color || typeof color.red !== "number") {
      return null;
    }
    return {
      red: color.red,
      green: color.green,
      blue: color.blue
    };
  }

  function getBrightness(color) {
    if (!color) {
      return 0;
    }
    return (color.red * 299 + color.green * 587 + color.blue * 114) / 1000;
  }

  function shiftColor(color, amount) {
    return {
      red: clampColor(color.red + amount),
      green: clampColor(color.green + amount),
      blue: clampColor(color.blue + amount)
    };
  }

  function clampColor(value) {
    return Math.max(0, Math.min(255, Math.round(value)));
  }

  function toCssColor(color) {
    return "rgb(" + clampColor(color.red) + "," + clampColor(color.green) + "," + clampColor(color.blue) + ")";
  }

  function setThemeProperty(name, value) {
    document.documentElement.style.setProperty(name, value);
  }

  function bindEvents() {
    var index;

    autoButton.addEventListener("click", handleAutoClick);
    metricsCheckbox.addEventListener("change", handleManualMetricsChange);
    optionsToggle.addEventListener("click", handleOptionsToggle);
    figureStyle.addEventListener("change", handleFigureStyleChange);
    openTypePosition.addEventListener("change", handlePositionChange);

    for (index = 0; index < featureButtons.length; index += 1) {
      featureButtons[index].addEventListener("click", handleFeatureButtonClick);
      featureButtons[index].addEventListener("mouseenter", scheduleFeatureTooltip);
      featureButtons[index].addEventListener("mouseleave", hideFeatureTooltip);
      featureButtons[index].addEventListener("focus", scheduleFeatureTooltip);
      featureButtons[index].addEventListener("blur", hideFeatureTooltip);
      featureButtons[index].addEventListener("mousedown", hideFeatureTooltip);
    }

    for (index = 0; index < optionCheckboxes.length; index += 1) {
      optionCheckboxes[index].addEventListener("change", handleOptionCheckboxChange);
    }

    if (window.__adobe_cep__ && window.__adobe_cep__.addEventListener) {
      window.__adobe_cep__.addEventListener(THEME_EVENT, applyHostTheme);
      window.__adobe_cep__.addEventListener(FLYOUT_EVENT, handleFlyoutMenu);
    }

    window.addEventListener("resize", hideFeatureTooltip);
  }

  bindEvents();
  applyHostTheme();
  renderAutoButton();
  setOptionsShown(false, false);
  bootstrapHost();
  window.setInterval(function () {
    refreshState();
  }, POLL_INTERVAL_MS);
}());
