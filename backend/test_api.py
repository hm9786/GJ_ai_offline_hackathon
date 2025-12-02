"""
백엔드 API 테스트 스크립트
실행: python test_api.py
"""
import asyncio
import httpx
import json

BASE_URL = "http://localhost:8000"

async def test_health():
    """헬스 체크 테스트"""
    print("=" * 50)
    print("🔍 Testing Health Check...")
    print("=" * 50)
    
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{BASE_URL}/api/health")
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}")
    print()

async def test_chat():
    """일반 챗봇 테스트"""
    print("=" * 50)
    print("💬 Testing Chat API (Non-streaming)...")
    print("=" * 50)
    
    payload = {
        "messages": [
            {"role": "user", "content": "안녕하세요! 서울 강남구에 대해 알려주세요."}
        ],
        "user_info": {
            "budget": "15억",
            "family_type": "4인 가족"
        }
    }
    
    print(f"Request: {json.dumps(payload, indent=2, ensure_ascii=False)}")
    print()
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            f"{BASE_URL}/api/chat",
            json=payload
        )
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            result = response.json()
            print(f"Response: {result['response']}")
            print(f"Timestamp: {result['timestamp']}")
        else:
            print(f"Error: {response.text}")
    print()

async def test_stream():
    """스트리밍 챗봇 테스트"""
    print("=" * 50)
    print("⚡ Testing Stream API...")
    print("=" * 50)
    
    payload = {
        "messages": [
            {"role": "user", "content": "경기도 성남시 분당구의 장단점을 알려주세요."}
        ]
    }
    
    print(f"Request: {json.dumps(payload, indent=2, ensure_ascii=False)}")
    print()
    print("Streaming response:")
    print("-" * 50)
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream(
            "POST",
            f"{BASE_URL}/api/chat/stream",
            json=payload
        ) as response:
            if response.status_code != 200:
                print(f"Error: {response.status_code}")
                return
            
            full_message = ""
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    try:
                        data = json.loads(line[6:])
                        if data.get("content"):
                            content = data["content"]
                            print(content, end="", flush=True)
                            full_message += content
                        elif data.get("done"):
                            print()
                            print("-" * 50)
                            print(f"✅ Streaming complete!")
                            break
                        elif data.get("error"):
                            print(f"\n❌ Error: {data['error']}")
                            break
                    except json.JSONDecodeError:
                        pass
    print()

async def test_analyze():
    """지역 분석 테스트"""
    print("=" * 50)
    print("📊 Testing Analysis API...")
    print("=" * 50)
    
    payload = {
        "messages": [
            {"role": "user", "content": "30대 부부이고 아이가 하나 있습니다."},
            {"role": "agent", "content": "안녕하세요! 자녀 교육을 중요하게 생각하시나요?"},
            {"role": "user", "content": "네, 교육이 가장 중요합니다. 예산은 15억 정도입니다."},
            {"role": "agent", "content": "교통 접근성도 중요하신가요?"},
            {"role": "user", "content": "네, 강남으로 출퇴근해야 해서 교통이 편리해야 합니다."}
        ],
        "user_info": {
            "age": "30대",
            "family_type": "3인 가족",
            "budget": "15억"
        }
    }
    
    print(f"Request: Analyzing {len(payload['messages'])} messages...")
    print()
    
    async with httpx.AsyncClient(timeout=90.0) as client:
        response = await client.post(
            f"{BASE_URL}/api/analyze",
            json=payload
        )
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            result = response.json()
            print(f"Analysis Result:")
            print(json.dumps(result, indent=2, ensure_ascii=False))
        else:
            print(f"Error: {response.text}")
    print()

async def main():
    """모든 테스트 실행"""
    print("\n")
    print("🚀 " + "=" * 46 + " 🚀")
    print("   Regional AI Chatbot Backend API Test")
    print("🚀 " + "=" * 46 + " 🚀")
    print("\n")
    
    try:
        # 1. 헬스 체크
        await test_health()
        
        # 2. 일반 챗봇
        await test_chat()
        
        # 3. 스트리밍 챗봇
        await test_stream()
        
        # 4. 지역 분석
        await test_analyze()
        
        print("=" * 50)
        print("✅ All tests completed!")
        print("=" * 50)
        
    except httpx.ConnectError:
        print("\n❌ Connection Error!")
        print("백엔드 서버가 실행 중인지 확인하세요.")
        print("실행 명령: python main.py")
        print(f"서버 주소: {BASE_URL}")
    except Exception as e:
        print(f"\n❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())

