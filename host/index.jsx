/*
SCRIPTMETA-BEGIN
Script-ID=com.gyahtei.indesign.proportionalmetrics.panel.v3
Version=1.2.0
Meta-URL=https://github.com/SatoruTakahashi7/InDesign-OpenType-panel
Target-App=indesign
Name=OpenTypeパネル / OpenType Panel
Author=GYAHTEI Design Laboratory / Satoru Takahashi
Description-BEGIN
InDesignのCEPパネルから、選択文字またはテキストカーソル位置の
プロポーショナルメトリクスと各種OpenType機能を操作します。
自動モードでは、カーニングが「メトリクス」の範囲だけをオンにします。
Description-END
SCRIPTMETA-END


    ProportionalMetricsPanel-ZXP / host/index.jsx
    Japanese name: プロポーショナルメトリクスパネル

    Version: 1.2.0
    Updated: 2026-08-04
    GYAHTEI Design Laboratory
    @gyahtei_satoru
    Developed with ChatGPT
    InDesign CEPパネル用ホストスクリプト

    簡単な説明
    CEPパネルのチェック状態とInDesignのOpenType属性を同期します。
    Aがオンのときは、カーニング方式に応じて自動設定します。

    ■注意
    必ず複製データ、または元に戻せる状態で検証してから使用してください。
    Node.jsの構文確認だけではInDesignのDOM動作は確認できません。
    本スクリプトの使用は、利用者自身の責任で行ってください。
    本スクリプトの使用により生じたデータ損失、文字化け、レイアウト崩れ、
    その他一切の損害について、制作者・提供者は責任を負いません。

    Credits:
- Planning / testing / direction: GYAHTEI Design Laboratory @gyahtei_satoru
- Development support: ChatGPT
*/

$._PMPanel = $._PMPanel || {};

(function (api) {
    "use strict";

    var BOOLEAN_PROPERTIES = {
        ligatures: true,
        otfDiscretionaryLigature: true,
        otfContextualAlternate: true,
        otfSwash: true,
        otfStylisticAlternate: true,
        otfTitling: true,
        otfOrdinal: true,
        otfFraction: true,
        otfSlashedZero: true,
        otfHVKana: true,
        otfRomanItalics: true
    };

    var BOOLEAN_PROPERTY_ORDER = [
        "ligatures",
        "otfDiscretionaryLigature",
        "otfContextualAlternate",
        "otfSwash",
        "otfStylisticAlternate",
        "otfTitling",
        "otfOrdinal",
        "otfFraction",
        "otfSlashedZero",
        "otfHVKana",
        "otfRomanItalics"
    ];

    api.getState = function (autoMode) {
        var target;

        try {
            target = getTextSelection();
            if (!target) {
                return "none||||||";
            }

            if (autoMode) {
                applyAutomaticRule(target);
            }

            return "ok|"
                + getMetricsState(target)
                + "|"
                + getKerningState(target)
                + "|"
                + getBooleanFeatureStates(target)
                + "|"
                + getFigureStyleState(target)
                + "|"
                + getPositionState(target)
                + "|";
        } catch (error) {
            return "error||||||" + cleanMessage(error);
        }
    };

    api.setProportional = function (enabled) {
        var target;

        try {
            target = getTextSelection();
            if (!target) {
                return "none";
            }

            target.otfProportionalMetrics = Boolean(enabled);
            return "ok";
        } catch (_error) {
            return "error";
        }
    };

    api.setBooleanProperty = function (propertyName, enabled) {
        var target;

        if (!BOOLEAN_PROPERTIES[propertyName]) {
            return "error";
        }

        try {
            target = getTextSelection();
            if (!target) {
                return "none";
            }

            target[propertyName] = Boolean(enabled);
            return "ok";
        } catch (_error) {
            return "error";
        }
    };

    api.setEnumProperty = function (propertyName, valueName) {
        var target;
        var value;

        try {
            target = getTextSelection();
            if (!target) {
                return "none";
            }

            if (propertyName === "figureStyle") {
                value = getFigureStyleValue(valueName);
                if (value === null) {
                    return "error";
                }
                target.otfFigureStyle = value;
                return "ok";
            }

            if (propertyName === "position") {
                value = getPositionValue(valueName);
                if (value === null) {
                    return "error";
                }
                target.position = value;
                return "ok";
            }

            return "error";
        } catch (_error) {
            return "error";
        }
    };

    function getTextSelection() {
        var target;
        var value;

        if (app.documents.length === 0 || app.selection.length !== 1) {
            return null;
        }

        target = app.selection[0];
        if (!target || target.isValid === false) {
            return null;
        }

        try {
            value = target.otfProportionalMetrics;
        } catch (_error) {
            return null;
        }

        if (typeof value === "undefined") {
            return null;
        }

        return target;
    }

    function getTextStyleRanges(target) {
        var ranges;

        try {
            if (target.textStyleRanges && target.textStyleRanges.length > 0) {
                ranges = target.textStyleRanges.everyItem().getElements();
                if (ranges && ranges.length > 0) {
                    return ranges;
                }
            }
        } catch (_error) {
            // 挿入点などでは、対象自身を使用する。
        }

        return [target];
    }

    function applyAutomaticRule(target) {
        var ranges = getTextStyleRanges(target);
        var index;
        var range;
        var desired;

        for (index = 0; index < ranges.length; index += 1) {
            range = ranges[index];
            desired = isMetricsKerning(range.kerningMethod);

            if (range.otfProportionalMetrics !== desired) {
                range.otfProportionalMetrics = desired;
            }
        }
    }

    function getMetricsState(target) {
        var ranges = getTextStyleRanges(target);
        var hasOn = false;
        var hasOff = false;
        var index;
        var value;

        for (index = 0; index < ranges.length; index += 1) {
            value = ranges[index].otfProportionalMetrics;

            if (value === true) {
                hasOn = true;
            } else if (value === false) {
                hasOff = true;
            } else {
                return "mixed";
            }

            if (hasOn && hasOff) {
                return "mixed";
            }
        }

        return hasOn ? "on" : "off";
    }

    function getKerningState(target) {
        var ranges = getTextStyleRanges(target);
        var hasMetrics = false;
        var hasOther = false;
        var index;

        for (index = 0; index < ranges.length; index += 1) {
            if (isMetricsKerning(ranges[index].kerningMethod)) {
                hasMetrics = true;
            } else {
                hasOther = true;
            }

            if (hasMetrics && hasOther) {
                return "mixed";
            }
        }

        return hasMetrics ? "metrics" : "other";
    }

    function getBooleanFeatureStates(target) {
        var states = [];
        var index;
        var propertyName;

        for (index = 0; index < BOOLEAN_PROPERTY_ORDER.length; index += 1) {
            propertyName = BOOLEAN_PROPERTY_ORDER[index];
            states.push(propertyName + ":" + getBooleanPropertyState(target, propertyName));
        }

        return states.join(",");
    }

    function getBooleanPropertyState(target, propertyName) {
        var ranges = getTextStyleRanges(target);
        var hasOn = false;
        var hasOff = false;
        var index;
        var value;

        for (index = 0; index < ranges.length; index += 1) {
            value = ranges[index][propertyName];

            if (value === true) {
                hasOn = true;
            } else if (value === false) {
                hasOff = true;
            } else {
                return "mixed";
            }

            if (hasOn && hasOff) {
                return "mixed";
            }
        }

        return hasOn ? "on" : "off";
    }

    function getFigureStyleState(target) {
        return getUniformEnumState(target, "otfFigureStyle", getFigureStyleName);
    }

    function getPositionState(target) {
        return getUniformEnumState(target, "position", getPositionName);
    }

    function getUniformEnumState(target, propertyName, nameFunction) {
        var ranges = getTextStyleRanges(target);
        var firstName = null;
        var currentName;
        var index;

        for (index = 0; index < ranges.length; index += 1) {
            currentName = nameFunction(ranges[index][propertyName]);
            if (!currentName) {
                return "mixed";
            }

            if (firstName === null) {
                firstName = currentName;
            } else if (currentName !== firstName) {
                return "mixed";
            }
        }

        return firstName || "mixed";
    }

    function getFigureStyleName(value) {
        if (value === OTFFigureStyle.DEFAULT_VALUE) {
            return "default";
        }
        if (value === OTFFigureStyle.PROPORTIONAL_LINING) {
            return "proportionalLining";
        }
        if (value === OTFFigureStyle.PROPORTIONAL_OLDSTYLE) {
            return "proportionalOldstyle";
        }
        if (value === OTFFigureStyle.TABULAR_LINING) {
            return "tabularLining";
        }
        if (value === OTFFigureStyle.TABULAR_OLDSTYLE) {
            return "tabularOldstyle";
        }
        return null;
    }

    function getFigureStyleValue(name) {
        if (name === "default") {
            return OTFFigureStyle.DEFAULT_VALUE;
        }
        if (name === "proportionalLining") {
            return OTFFigureStyle.PROPORTIONAL_LINING;
        }
        if (name === "proportionalOldstyle") {
            return OTFFigureStyle.PROPORTIONAL_OLDSTYLE;
        }
        if (name === "tabularLining") {
            return OTFFigureStyle.TABULAR_LINING;
        }
        if (name === "tabularOldstyle") {
            return OTFFigureStyle.TABULAR_OLDSTYLE;
        }
        return null;
    }

    function getPositionName(value) {
        if (value === Position.NORMAL) {
            return "normal";
        }
        if (value === Position.OT_SUPERSCRIPT) {
            return "otSuperscript";
        }
        if (value === Position.OT_SUBSCRIPT) {
            return "otSubscript";
        }
        if (value === Position.OT_NUMERATOR) {
            return "numerator";
        }
        if (value === Position.OT_DENOMINATOR) {
            return "denominator";
        }
        return null;
    }

    function getPositionValue(name) {
        if (name === "normal") {
            return Position.NORMAL;
        }
        if (name === "otSuperscript") {
            return Position.OT_SUPERSCRIPT;
        }
        if (name === "otSubscript") {
            return Position.OT_SUBSCRIPT;
        }
        if (name === "numerator") {
            return Position.OT_NUMERATOR;
        }
        if (name === "denominator") {
            return Position.OT_DENOMINATOR;
        }
        return null;
    }

    function isMetricsKerning(value) {
        var normalized;

        if (typeof value !== "string") {
            return false;
        }

        normalized = value.toLowerCase().replace(/\s+/g, "");
        normalized = normalized.replace(/^\$id\//, "");

        return normalized === "metrics" || normalized === "メトリクス";
    }

    function cleanMessage(error) {
        var message = error && error.message ? error.message : String(error);
        return message.replace(/[|\r\n]+/g, " ");
    }
}($._PMPanel));
