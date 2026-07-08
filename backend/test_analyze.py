# test_analyze.py
"""
결정론적 지역 추천 엔진 단위 테스트 (외부 의존성 없이 실행).

실행: python test_analyze.py
- compute_region_scores 가 3개 이상 지역을 점수 내림차순 + 정수 지표로 반환
- 고소득+자녀 입력과 저소득+무자녀 입력이 서로 다른 결과를 냄
- OPENAI_API_KEY 미설정(LLM=None) 상태에서 analyze_personalized 폴백 동작
"""
import os
import json
import asyncio

# LLM 이 없어도 동작해야 하므로 키를 명시적으로 비운다.
os.environ["OPENAI_API_KEY"] = ""

from agent import ChatAgent, compute_region_scores


def _load_regions():
    with open(os.path.join(os.path.dirname(__file__), "data", "regions.json"), encoding="utf-8") as f:
        return json.load(f)


def test_compute_ranked_desc_with_int_metrics():
    regions = _load_regions()
    user_info = {"age": 47, "has_children": True, "children_count": 2,
                 "employment_status": "재직중", "monthly_income": "200-300만원"}
    ranked = compute_region_scores(user_info, regions)

    assert len(ranked) >= 3, f"기대: 3개 이상, 실제: {len(ranked)}"

    scores = [r["score"] for r in ranked]
    assert scores == sorted(scores, reverse=True), f"점수 내림차순 아님: {scores}"

    for i, r in enumerate(ranked, 1):
        assert r["rank"] == i, f"rank 불일치: {r['rank']} != {i}"
        assert isinstance(r["score"], int) and 0 <= r["score"] <= 100, f"score 범위/타입 오류: {r['score']}"
        for m, v in r["metrics"].items():
            assert isinstance(v, int) and 0 <= v <= 100, f"metric {m} 오류: {v}"

    # 기본 페르소나(자녀2·중년) → 여수시 1위 기대
    assert ranked[0]["name"] == "여수시", f"top_pick 기대 여수시, 실제 {ranked[0]['name']}"
    print(f"[PASS] ranked desc / int metrics — top={ranked[0]['name']}({ranked[0]['score']}), scores={scores}")


def test_input_changes_result():
    regions = _load_regions()
    high_income_children = {"age": 40, "has_children": True, "children_count": 2,
                            "employment_status": "재직중", "monthly_income": "500만원 이상"}
    low_income_no_children = {"age": 27, "has_children": False,
                              "employment_status": "구직중", "monthly_income": "100만원 미만"}

    a = compute_region_scores(high_income_children, regions)
    b = compute_region_scores(low_income_no_children, regions)

    scores_a = {r["name"]: r["score"] for r in a}
    scores_b = {r["name"]: r["score"] for r in b}
    order_a = [r["name"] for r in a]
    order_b = [r["name"] for r in b]

    assert scores_a != scores_b or order_a != order_b, \
        f"입력이 달라도 결과가 동일함: {scores_a} vs {scores_b}"
    print(f"[PASS] input-driven — highIncome+children={scores_a}, lowIncome+noChildren={scores_b}")


def test_determinism():
    regions = _load_regions()
    ui = {"age": 33, "has_children": True, "monthly_income": "300-400만원"}
    first = compute_region_scores(ui, regions)
    second = compute_region_scores(ui, regions)
    assert first == second, "동일 입력에 다른 출력 (비결정론적)"
    print("[PASS] deterministic — same input -> same output")


def test_analyze_fallback_no_key():
    async def run():
        agent = ChatAgent()
        await agent.initialize()  # 키 없음 → llm None, rag 초기화
        assert agent.llm is None, "키가 없는데 LLM 이 초기화됨"
        report = await agent.analyze_personalized({
            "age": 47, "has_children": True, "children_count": 2,
            "employment_status": "재직중", "monthly_income": "200-300만원",
            "children_grades": ["초5", "고1"],
        })
        # 계약 필드 검증
        assert set(["persona_summary", "top_pick", "generated_at", "regions"]).issubset(report.keys())
        assert report["top_pick"] == report["regions"][0]["name"]
        assert len(report["regions"]) == 3
        for rank, reg in enumerate(report["regions"], 1):
            assert reg["rank"] == rank
            assert isinstance(reg["score"], int)
            assert len(reg["reasons"]) >= 2
            assert set(["housing", "jobs", "education", "culture"]) == set(reg["metrics"].keys())
        print("[PASS] fallback report (no key) — " + json.dumps(report, ensure_ascii=False)[:200] + " ...")
        return report

    return asyncio.run(run())


if __name__ == "__main__":
    test_compute_ranked_desc_with_int_metrics()
    test_input_changes_result()
    test_determinism()
    report = test_analyze_fallback_no_key()
    print("\n--- Sample /api/analyze 'analysis' payload (no-key fallback) ---")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print("\nAll tests passed ✅")
