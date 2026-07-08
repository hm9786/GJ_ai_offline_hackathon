import React from 'react';
import { MapPin, CheckCircle, Sparkles } from 'lucide-react';
import type { Region } from '@/types';

interface VerticalRegionCardProps {
  region: Region;
  onSelect?: (regionName: string) => void;
  showActions?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const VerticalRegionCard: React.FC<VerticalRegionCardProps> = ({ 
  region, 
  onSelect, 
  showActions = false,
  size = 'medium'
}) => {
  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-br from-yellow-400 to-orange-500';
      case 2:
        return 'bg-gradient-to-br from-gray-300 to-gray-400';
      case 3:
        return 'bg-gradient-to-br from-orange-300 to-orange-400';
      default:
        return 'bg-gradient-to-br from-gray-300 to-gray-400';
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'small':
        return {
          card: 'p-3',
          rank: 'w-8 h-8 text-sm',
          title: 'text-sm',
          score: 'text-xs',
          stats: 'grid-cols-2 gap-1',
          statBox: 'p-1.5',
          statLabel: 'text-xs',
          statValue: 'text-xs',
          benefitTitle: 'text-xs',
          benefitIcon: 'w-3 h-3',
          benefitText: 'text-xs',
          mapIcon: 'w-4 h-4'
        };
      case 'large':
        return {
          card: 'p-6',
          rank: 'w-16 h-16 text-xl',
          title: 'text-2xl',
          score: 'text-base',
          stats: 'grid-cols-2 gap-3',
          statBox: 'p-4',
          statLabel: 'text-sm',
          statValue: 'text-xl',
          benefitTitle: 'text-base',
          benefitIcon: 'w-5 h-5',
          benefitText: 'text-base',
          mapIcon: 'w-8 h-8'
        };
      default: // medium
        return {
          card: 'p-4',
          rank: 'w-12 h-12 text-lg',
          title: 'text-lg',
          score: 'text-sm',
          stats: 'grid-cols-2 gap-2',
          statBox: 'p-3',
          statLabel: 'text-xs',
          statValue: 'text-base',
          benefitTitle: 'text-sm',
          benefitIcon: 'w-4 h-4',
          benefitText: 'text-sm',
          mapIcon: 'w-6 h-6'
        };
    }
  };

  const classes = getSizeClasses();

  return (
    <div className={`bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all ${classes.card}`}>
      {/* 헤더 - 순위와 지역명 */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex flex-col items-center text-center flex-1">
          <div className={`${classes.rank} rounded-full flex items-center justify-center font-bold text-white ${getRankColor(region.rank)} mb-2`}>
            {region.rank}
          </div>
          <div>
            <h3 className={`${classes.title} font-bold text-gray-900 mb-1`}>{region.name}</h3>
            <p className={`text-primary-600 font-semibold ${classes.score}`}>매칭 점수: {region.score}점</p>
          </div>
        </div>
        <MapPin className={`${classes.mapIcon} text-primary-600 flex-shrink-0`} />
      </div>

      {/* 통계 정보 - 2x2 그리드 */}
      <div className={`${classes.stats} mb-4`}>
        <div className={`text-center ${classes.statBox} bg-primary-50 rounded-lg`}>
          <p className={`${classes.statLabel} text-gray-600 mb-1`}>주거비</p>
          <p className={`${classes.statValue} font-bold text-primary-600`}>{region.housing}억</p>
        </div>
        <div className={`text-center ${classes.statBox} bg-primary-50 rounded-lg`}>
          <p className={`${classes.statLabel} text-gray-600 mb-1`}>일자리</p>
          <p className={`${classes.statValue} font-bold text-primary-600`}>{region.job}점</p>
        </div>
        <div className={`text-center ${classes.statBox} bg-primary-50 rounded-lg`}>
          <p className={`${classes.statLabel} text-gray-600 mb-1`}>교육환경</p>
          <p className={`${classes.statValue} font-bold text-primary-600`}>{region.education}점</p>
        </div>
        <div className={`text-center ${classes.statBox} bg-primary-50 rounded-lg`}>
          <p className={`${classes.statLabel} text-gray-600 mb-1`}>문화생활</p>
          <p className={`${classes.statValue} font-bold text-primary-600`}>{region.culture}점</p>
        </div>
      </div>

      {/* 주요 혜택 */}
      <div className="mb-4">
        <h4 className={`font-semibold text-gray-900 mb-2 flex items-center gap-2 ${classes.benefitTitle}`}>
          <Sparkles className={`${classes.benefitIcon} text-primary-600`} />
          주요 혜택
        </h4>
        <div className="space-y-1">
          {region.benefits.slice(0, size === 'small' ? 2 : 3).map((benefit, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <CheckCircle className={`${classes.benefitIcon} text-green-500 flex-shrink-0 mt-0.5`} />
              <p className={`text-gray-700 ${classes.benefitText} leading-relaxed`}>{benefit}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 액션 버튼들 */}
      {showActions && onSelect && (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => onSelect(region.name)}
            className="w-full bg-primary-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-primary-700 transition-all flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            최종 결정
          </button>
          <button className="w-full px-4 py-2 border-2 border-primary-600 text-primary-600 rounded-lg font-semibold hover:bg-primary-50 transition-all">
            상세보기
          </button>
        </div>
      )}
    </div>
  );
};

export default VerticalRegionCard;
