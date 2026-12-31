"""Formal non-ML Statistical Detection Engine using SciPy and NumPy.

No artificial intelligence or machine learning models are used anywhere in this module.
All anomaly decisions derive from auditable statistical equations:
1. Quantum Bit Error Rate (QBER) = k / n
2. Exact one-sided Binomial Test (scipy.stats.binomtest) vs. baseline error p0
3. Chi-Square Goodness-of-Fit (scipy.stats.chisquare) on measured bit balance
4. Wilson Score 95% Confidence Interval for error rate
5. Hoeffding Concentration Bound: P(QBER - p0 >= eps) <= exp(-2 * n * eps^2)
"""

from __future__ import annotations

import math
from typing import Any

from scipy.stats import binomtest, chisquare

from app.core.math_models.contracts import PipelineStage, StageArtifact


def _wilson_confidence_interval(k: int, n: int, z: float = 1.959964) -> tuple[float, float]:
    """Compute Wilson score 95% confidence interval for a binomial proportion."""
    if n <= 0:
        return (0.0, 0.0)
    phat = k / n
    denom = 1.0 + (z**2) / n
    center = (phat + (z**2) / (2.0 * n)) / denom
    half_width = (
        z * math.sqrt((phat * (1.0 - phat) + (z**2) / (4.0 * n)) / n)
    ) / denom
    return (round(max(0.0, center - half_width), 6), round(min(1.0, center + half_width), 6))


class SciPyStatisticalDetector:
    """Pure statistical anomaly and threat detector (strictly non-ML)."""

    def detect(
        self,
        experiment_id: str,
        verification_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        payload = verification_artifact.payload
        records: list[dict[str, Any]] = payload.get("qubit_records", [])
        n = len(records)
        k = sum(1 for r in records if not r.get("matched", True))

        baseline_p0 = float(parameters.get("baseline_error_rate", 0.02))
        alpha = float(parameters.get("significance_alpha", 0.05))
        qber_warning = float(parameters.get("qber_warning_threshold", 0.05))
        qber_alert = float(parameters.get("qber_alert_threshold", 0.11))
        fidelity_min = float(parameters.get("fidelity_threshold", 0.90))

        qber = k / n if n > 0 else 0.0
        mean_fidelity = float(payload.get("mean_fidelity", 0.0))

        # 1. Exact one-sided Binomial hypothesis test: H0: p <= p0 vs H1: p > p0
        if n > 0:
            binom_res = binomtest(k, n, p=max(1e-6, min(1.0 - 1e-6, baseline_p0)), alternative="greater")
            binomial_p_value = float(binom_res.pvalue)
        else:
            binomial_p_value = 1.0

        # 2. Chi-square test on measured 0 vs 1 distribution against uniform (0.5 / 0.5)
        zeros = sum(1 for r in records if int(r.get("measured_bit", 0)) == 0)
        ones = n - zeros
        if n >= 4:
            chi_res = chisquare(f_obs=[zeros, ones], f_exp=[n / 2.0, n / 2.0])
            chi_stat = float(chi_res.statistic)
            chi_p_value = float(chi_res.pvalue)
        else:
            chi_stat = 0.0
            chi_p_value = 1.0

        # 3. Wilson 95% confidence interval for QBER
        ci_low, ci_high = _wilson_confidence_interval(k, n)

        # 4. One-sided Hoeffding tail bound for deviation above baseline_p0
        eps = max(0.0, qber - baseline_p0)
        hoeffding_bound = float(math.exp(-2.0 * n * (eps**2))) if n > 0 else 1.0

        # 5. Deterministic composite statistical anomaly score in [0, 100]
        failed_checks: list[str] = list(payload.get("failed_checks", []))
        integrity_penalty = 0.0
        for check_name in failed_checks:
            if check_name in {
                "document_digest_integrity",
                "signature_commitment_match",
                "nonce_freshness",
                "sender_identity",
            }:
                integrity_penalty += 45.0

        qber_score = min(50.0, (qber / max(qber_alert, 1e-6)) * 35.0)
        fidelity_score = min(30.0, max(0.0, (1.0 - mean_fidelity) * 60.0))
        pval_score = 20.0 if (binomial_p_value < alpha and qber >= qber_warning) else 0.0
        anomaly_score = round(min(100.0, integrity_penalty + qber_score + fidelity_score + pval_score), 2)

        # 6. Transparent decision flags
        statistically_anomalous = (
            qber >= qber_alert
            or (binomial_p_value < alpha and qber >= qber_warning)
            or mean_fidelity < fidelity_min
            or len(failed_checks) > 0
        )

        # Per-basis QBER breakdown for detailed visualization
        basis_stats: dict[str, dict[str, Any]] = {}
        for basis in ("Z", "X", "Y"):
            subset = [r for r in records if r.get("basis") == basis]
            if not subset:
                continue
            b_err = sum(1 for r in subset if not r.get("matched", True))
            basis_stats[basis] = {
                "total": len(subset),
                "errors": b_err,
                "qber": round(b_err / len(subset), 4),
                "mean_fidelity": round(sum(float(r["fidelity"]) for r in subset) / len(subset), 4),
            }

        return StageArtifact(
            stage=PipelineStage.STATISTICAL_DETECTION,
            experiment_id=experiment_id,
            schema_version="1.0.0",
            metadata={"detector": "scipy_statistical_non_ml", "uses_ml": False},
            payload={
                **payload,
                "detection_method": "statistical_non_ml",
                "total_samples": n,
                "error_count": k,
                "qber": round(qber, 6),
                "baseline_error_rate": baseline_p0,
                "qber_warning_threshold": qber_warning,
                "qber_alert_threshold": qber_alert,
                "significance_alpha": alpha,
                "binomial_p_value": round(binomial_p_value, 8),
                "chi_square_statistic": round(chi_stat, 6),
                "chi_square_p_value": round(chi_p_value, 6),
                "wilson_ci_95": {"low": ci_low, "high": ci_high},
                "hoeffding_upper_bound": round(hoeffding_bound, 8),
                "anomaly_score": anomaly_score,
                "statistically_anomalous": statistically_anomalous,
                "security_score": round(max(0.0, 100.0 - anomaly_score), 2),
                "basis_statistics": basis_stats,
                "measured_distribution": {"zeros": zeros, "ones": ones},
            },
        )
