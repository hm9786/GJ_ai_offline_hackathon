import React from 'react';
import { Users, ArrowRight, User, Heart, Briefcase, Baby, GraduationCap, DollarSign, MapPin, FileText, X } from 'lucide-react';
import type { UserData } from '@/types';

interface InfoInputPageProps {
  userData: UserData;
  setUserData: (data: UserData) => void;
  onStartChat: () => void;
  onBackToMain: () => void;
}

const InfoInputPage: React.FC<InfoInputPageProps> = ({ userData, setUserData, onStartChat, onBackToMain }) => {
  const handleSubmit = () => {
    if (userData.age && userData.gender && userData.employmentStatus && userData.maritalStatus && userData.hasChildren !== undefined) {
      onStartChat();
    }
  };

  const handleChildrenGradeChange = (grade: string) => {
    const currentGrades = userData.childrenGrades || [];
    const newGrades = currentGrades.includes(grade)
      ? currentGrades.filter(g => g !== grade)
      : [...currentGrades, grade];
    setUserData({...userData, childrenGrades: newGrades});
  };

  const isFormValid = userData.age && userData.gender && userData.employmentStatus && userData.maritalStatus && userData.hasChildren !== undefined;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl p-8 md:p-12 relative">
        {/* X 버튼 */}
        <button
          onClick={onBackToMain}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all"
          aria-label="메인페이지로 돌아가기"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="text-center mb-8">
          <div className="inline-block p-3 bg-primary-100 rounded-full mb-4">
            <Users className="w-10 h-10 text-primary-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">사용자 정보 수집</h2>
          <p className="text-gray-600">맞춤형 지역 추천을 위해 기본 정보를 알려주세요</p>
        </div>

        <div className="space-y-8">
          {/* 1. 나이 (NUMBER INPUT) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <User className="w-5 h-5 text-primary-600" />
              1. 나이 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-4">
              <input
                type="number"
                min="0"
                max="100"
                value={userData.age || ''}
                onChange={(e) => setUserData({...userData, age: parseInt(e.target.value) || 0})}
                placeholder="나이"
                className="w-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-center text-lg font-semibold"
              />
              <span className="text-lg text-gray-600">세</span>
            </div>
          </div>

          {/* 2. 성별 (RADIO) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <User className="w-5 h-5 text-primary-600" />
              2. 성별 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-8">
              {['남성', '여성'].map((gender) => (
                <label key={gender} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value={gender}
                    checked={userData.gender === gender}
                    onChange={(e) => setUserData({...userData, gender: e.target.value})}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">{gender}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 3. 고용상태 (RADIO) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <Briefcase className="w-5 h-5 text-primary-600" />
              3. 고용상태 <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {['학생', '재직중', '구직중', '자영업', '프리랜서', '기타'].map((status) => (
                <label key={status} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="employmentStatus"
                    value={status}
                    checked={userData.employmentStatus === status}
                    onChange={(e) => setUserData({...userData, employmentStatus: e.target.value})}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">{status}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 4. 혼인상태 (RADIO) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <Heart className="w-5 h-5 text-primary-600" />
              4. 혼인상태 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-8">
              {['미혼', '기혼', '이혼', '별거', '사별'].map((status) => (
                <label key={status} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="maritalStatus"
                    value={status}
                    checked={userData.maritalStatus === status}
                    onChange={(e) => setUserData({...userData, maritalStatus: e.target.value})}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">{status}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 5. 자녀 유무 (TOGGLE) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <Baby className="w-5 h-5 text-primary-600" />
              5. 자녀 유무 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">없음</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={userData.hasChildren || false}
                  onChange={(e) => setUserData({
                    ...userData, 
                    hasChildren: e.target.checked,
                    childrenCount: e.target.checked ? userData.childrenCount : undefined,
                    childrenGrades: e.target.checked ? userData.childrenGrades : undefined
                  })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
              </label>
              <span className="text-sm text-gray-600">있음</span>
            </div>
          </div>

          {/* 6. 자녀 수 (SPINNER, 조건부) */}
          {userData.hasChildren && (
            <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
              <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                <Baby className="w-5 h-5 text-primary-600" />
                6. 자녀 수
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUserData({...userData, childrenCount: Math.max(1, (userData.childrenCount || 1) - 1)})}
                  className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded-full flex items-center justify-center text-gray-600"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={userData.childrenCount || 1}
                  onChange={(e) => setUserData({...userData, childrenCount: parseInt(e.target.value) || 1})}
                  className="w-16 text-center border border-gray-300 rounded-md py-1"
                />
                <button
                  type="button"
                  onClick={() => setUserData({...userData, childrenCount: Math.min(10, (userData.childrenCount || 1) + 1)})}
                  className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded-full flex items-center justify-center text-gray-600"
                >
                  +
                </button>
                <span className="text-sm text-gray-600 ml-2">명</span>
              </div>
            </div>
          )}

          {/* 7. 자녀 학년 (CHECKBOX, 조건부) */}
          {userData.hasChildren && (
            <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
              <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                <GraduationCap className="w-5 h-5 text-primary-600" />
                7. 자녀 학년 (중복 선택 가능)
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {['유치원', '초등학교', '중학교', '고등학교', '대학교', '기타'].map((grade) => (
                  <label key={grade} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(userData.childrenGrades || []).includes(grade)}
                      onChange={() => handleChildrenGradeChange(grade)}
                      className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
                    />
                    <span className="text-sm text-gray-700">{grade}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* 8. 월 소득 (DROPDOWN, 선택) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <DollarSign className="w-5 h-5 text-primary-600" />
              8. 월 소득 (선택사항)
            </label>
            <select
              value={userData.monthlyIncome || ''}
              onChange={(e) => setUserData({...userData, monthlyIncome: e.target.value || undefined})}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">선택하지 않음</option>
              <option value="100만원 미만">100만원 미만</option>
              <option value="100-200만원">100-200만원</option>
              <option value="200-300만원">200-300만원</option>
              <option value="300-400만원">300-400만원</option>
              <option value="400-500만원">400-500만원</option>
              <option value="500만원 이상">500만원 이상</option>
            </select>
          </div>

          {/* 9. 현재 거주지 (DROPDOWN, 선택) */}
          <div className="space-y-4 pb-6 border-b border-dashed border-gray-200">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <MapPin className="w-5 h-5 text-primary-600" />
              9. 현재 거주지 (선택사항)
            </label>
            <select
              value={userData.currentResidence || ''}
              onChange={(e) => setUserData({...userData, currentResidence: e.target.value || undefined})}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">선택하지 않음</option>
              <option value="서울특별시">서울특별시</option>
              <option value="부산광역시">부산광역시</option>
              <option value="대구광역시">대구광역시</option>
              <option value="인천광역시">인천광역시</option>
              <option value="광주광역시">광주광역시</option>
              <option value="대전광역시">대전광역시</option>
              <option value="울산광역시">울산광역시</option>
              <option value="세종특별자치시">세종특별자치시</option>
              <option value="경기도">경기도</option>
              <option value="강원도">강원도</option>
              <option value="충청북도">충청북도</option>
              <option value="충청남도">충청남도</option>
              <option value="전라북도">전라북도</option>
              <option value="전라남도">전라남도</option>
              <option value="경상북도">경상북도</option>
              <option value="경상남도">경상남도</option>
              <option value="제주특별자치도">제주특별자치도</option>
            </select>
          </div>

          {/* 10. 기타 정보 (TEXTAREA, 선택) */}
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <FileText className="w-5 h-5 text-primary-600" />
              10. 기타 정보 (선택사항)
            </label>
            <textarea
              value={userData.additionalInfo || ''}
              onChange={(e) => setUserData({...userData, additionalInfo: e.target.value || undefined})}
              placeholder="추가로 알려주고 싶은 정보가 있다면 자유롭게 작성해주세요. (예: 특별한 요구사항, 선호하는 지역 특성 등)"
              rows={4}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
            />
          </div>

          {/* 제출 버튼 */}
          <div className="pt-8">
            <button
              onClick={handleSubmit}
              disabled={!isFormValid}
              className="w-full bg-primary-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-primary-700 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-3 group"
            >
              AI 에이전트와 상담 시작하기
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            {!isFormValid && (
              <p className="text-sm text-red-500 mt-2 text-center">
                필수 항목을 모두 선택해주세요
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InfoInputPage;