import { n as __exportAll } from "./chunk-BoAXSpZd.js";
//#region node_modules/@azure/msal-browser/dist/telemetry/BrowserPerformanceMeasurement.mjs
/*! @azure/msal-browser v5.6.1 2026-03-19 */
var BrowserPerformanceMeasurement_exports = /* @__PURE__ */ __exportAll({ BrowserPerformanceMeasurement: () => BrowserPerformanceMeasurement });
var BrowserPerformanceMeasurement = class BrowserPerformanceMeasurement {
	constructor(name, correlationId) {
		this.correlationId = correlationId;
		this.measureName = BrowserPerformanceMeasurement.makeMeasureName(name, correlationId);
		this.startMark = BrowserPerformanceMeasurement.makeStartMark(name, correlationId);
		this.endMark = BrowserPerformanceMeasurement.makeEndMark(name, correlationId);
	}
	static makeMeasureName(name, correlationId) {
		return `msal.measure.${name}.${correlationId}`;
	}
	static makeStartMark(name, correlationId) {
		return `msal.start.${name}.${correlationId}`;
	}
	static makeEndMark(name, correlationId) {
		return `msal.end.${name}.${correlationId}`;
	}
	static supportsBrowserPerformance() {
		return typeof window !== "undefined" && typeof window.performance !== "undefined" && typeof window.performance.mark === "function" && typeof window.performance.measure === "function" && typeof window.performance.clearMarks === "function" && typeof window.performance.clearMeasures === "function" && typeof window.performance.getEntriesByName === "function";
	}
	/**
	* Flush browser marks and measurements.
	* @param {string} correlationId
	* @param {SubMeasurement} measurements
	*/
	static flushMeasurements(correlationId, measurements) {
		if (BrowserPerformanceMeasurement.supportsBrowserPerformance()) try {
			measurements.forEach((measurement) => {
				const measureName = BrowserPerformanceMeasurement.makeMeasureName(measurement.name, correlationId);
				if (window.performance.getEntriesByName(measureName, "measure").length > 0) {
					window.performance.clearMeasures(measureName);
					window.performance.clearMarks(BrowserPerformanceMeasurement.makeStartMark(measureName, correlationId));
					window.performance.clearMarks(BrowserPerformanceMeasurement.makeEndMark(measureName, correlationId));
				}
			});
		} catch (e) {}
	}
	startMeasurement() {
		if (BrowserPerformanceMeasurement.supportsBrowserPerformance()) try {
			window.performance.mark(this.startMark);
		} catch (e) {}
	}
	endMeasurement() {
		if (BrowserPerformanceMeasurement.supportsBrowserPerformance()) try {
			window.performance.mark(this.endMark);
			window.performance.measure(this.measureName, this.startMark, this.endMark);
		} catch (e) {}
	}
	flushMeasurement() {
		if (BrowserPerformanceMeasurement.supportsBrowserPerformance()) try {
			const entriesForMeasurement = window.performance.getEntriesByName(this.measureName, "measure");
			if (entriesForMeasurement.length > 0) {
				const durationMs = entriesForMeasurement[0].duration;
				window.performance.clearMeasures(this.measureName);
				window.performance.clearMarks(this.startMark);
				window.performance.clearMarks(this.endMark);
				return durationMs;
			}
		} catch (e) {}
		return null;
	}
};
//#endregion
export { BrowserPerformanceMeasurement_exports as n, BrowserPerformanceMeasurement as t };

//# sourceMappingURL=BrowserPerformanceMeasurement-BQlq-cGB.js.map