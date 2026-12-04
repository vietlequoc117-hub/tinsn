import React, { useState, useMemo } from 'react';
import { 
  allGradesData, 
  allGradesChemistryData, 
  allGradesMathData, 
  allGradesPhysicsData, 
  allGradesBiologyData 
} from '../constants/matrixData';
import { ScoreConfig } from '../types';
import { Sparkles } from 'lucide-react';

export type SubjectType = 'Tin học' | 'Toán học' | 'Vật lí' | 'Hóa học' | 'Sinh học';

interface SelectionScreenProps {
  onGenerate: (
    selectedLessons: string[],
    scoreConfig: ScoreConfig,
    selectedGrade: string,
    difficulty: string,
    subject?: string,
    isEnglishExam?: boolean
  ) => void;
}

const SelectionScreen: React.FC<SelectionScreenProps> = ({ onGenerate }) => {
  const [subject, setSubject] = useState<SubjectType>('Tin học');
  const [selectedGrades, setSelectedGrades] = useState<string[]>(['11']);
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<string>('Cơ bản');
  const [isEnglishExam, setIsEnglishExam] = useState<boolean>(true);
  const [scoreConfig, setScoreConfig] = useState<ScoreConfig>({
    mc: 4.0,
    tf: 4.0,
    sa: 2.0,
    essay: 0.0,
  });

  const activeDataSource = useMemo(() => {
    switch (subject) {
      case 'Toán học': return allGradesMathData;
      case 'Vật lí': return allGradesPhysicsData;
      case 'Hóa học': return allGradesChemistryData;
      case 'Sinh học': return allGradesBiologyData;
      default: return allGradesData;
    }
  }, [subject]);

  const currentCurriculum = useMemo(() => {
     let temp: any[] = [];
     if (selectedGrades.includes('10') && activeDataSource['10']) {
         temp = [...temp, ...activeDataSource['10'].map(t => ({...t, topicName: `[Lớp 10] ${t.topicName}`}))];
     }
     if (selectedGrades.includes('11') && activeDataSource['11']) {
         temp = [...temp, ...activeDataSource['11'].map(t => ({...t, topicName: `[Lớp 11] ${t.topicName}`}))];
     }
     return temp;
  }, [selectedGrades, activeDataSource]);

  const allLessonNames = useMemo(() => 
    currentCurriculum.flatMap(topic => topic.units.map(unit => unit.name)), 
    [currentCurriculum]
  );
  
  const handleSubjectChange = (newSubject: SubjectType) => {
    if (newSubject !== subject) {
      setSubject(newSubject);
      setSelectedLessons([]);
    }
  };

  const handleGradeChange = (grade: string) => {
    setSelectedGrades(prev => 
        prev.includes(grade) ? prev.filter(g => g !== grade) : [...prev, grade]
    );
  };

  const handleCheckboxChange = (lessonName: string) => {
    setSelectedLessons(prevSelected =>
      prevSelected.includes(lessonName)
        ? prevSelected.filter(name => name !== lessonName)
        : [...prevSelected, lessonName]
    );
  };

  const handleSelectAll = () => {
    setSelectedLessons(allLessonNames);
  };

  const handleDeselectAll = () => {
    setSelectedLessons([]);
  };

  const handleDifficultyChange = (level: string) => {
    setDifficulty(level);
  };
  
  const handleScoreChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setScoreConfig(prevConfig => ({
      ...prevConfig,
      [name]: value === '' ? 0 : parseFloat(value),
    }));
  };
  
  const totalScore = useMemo(() => {
    return (scoreConfig.mc || 0) + (scoreConfig.tf || 0) + (scoreConfig.sa || 0) + (scoreConfig.essay || 0);
  }, [scoreConfig]);


  const handleSubmit = () => {
    if (selectedGrades.length === 0) {
        alert("Vui lòng chọn ít nhất một khối lớp.");
        return;
    }
    if (selectedLessons.length === 0) {
      alert("Vui lòng chọn ít nhất một bài học để tạo ma trận.");
      return;
    }
     if (totalScore !== 10) {
        alert(`Tổng số điểm phải bằng 10. Hiện tại là ${totalScore.toFixed(2)}.`);
        return;
    }
    const gradeStr = selectedGrades.length > 1 ? selectedGrades.sort().join(', ') : selectedGrades[0];
    onGenerate(selectedLessons, scoreConfig, gradeStr, difficulty, subject, isEnglishExam);
  };

  // Màu sắc chủ đạo theo môn học
  const getSubjectColorClasses = () => {
    switch (subject) {
      case 'Toán học':
        return {
          btnActive: 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-400',
          gradeActive: 'bg-indigo-600 text-white shadow-md',
          title: 'text-indigo-800'
        };
      case 'Vật lí':
        return {
          btnActive: 'bg-amber-600 text-white shadow-md ring-2 ring-amber-400',
          gradeActive: 'bg-amber-600 text-white shadow-md',
          title: 'text-amber-900'
        };
      case 'Hóa học':
        return {
          btnActive: 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-400',
          gradeActive: 'bg-emerald-600 text-white shadow-md',
          title: 'text-emerald-800'
        };
      case 'Sinh học':
        return {
          btnActive: 'bg-teal-600 text-white shadow-md ring-2 ring-teal-400',
          gradeActive: 'bg-teal-600 text-white shadow-md',
          title: 'text-teal-800'
        };
      default:
        return {
          btnActive: 'bg-blue-600 text-white shadow-md ring-2 ring-blue-400',
          gradeActive: 'bg-blue-600 text-white shadow-md',
          title: 'text-blue-800'
        };
    }
  };

  const colors = getSubjectColorClasses();

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
      <div className="max-w-4xl w-full mx-auto bg-white rounded-lg shadow-2xl p-6 sm:p-8">
        <div className="mb-6 border-b border-gray-200 pb-4 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">
            TẠO ĐỀ TIN = SONG NGỮ
          </h1>
        </div>

        <div className="mb-6">
            <h2 className={`text-xl font-bold ${colors.title} mb-4 text-center`}>1. Chọn khối lớp</h2>
            <div className="flex justify-center gap-4 flex-wrap">
                {['10', '11'].map(grade => (
                    <button 
                        key={grade}
                        onClick={() => handleGradeChange(grade)}
                        className={`px-6 py-2 rounded-lg font-semibold transition-all duration-200 ${
                          selectedGrades.includes(grade)
                            ? colors.gradeActive
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        {subject} {grade}
                    </button>
                ))}
            </div>
        </div>

        <div className="mb-8 p-4 border border-gray-300 rounded-lg bg-gray-50">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-2">
              <h2 className="text-xl font-bold text-slate-800">2. Phân bổ điểm</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  onClick={() => {
                    setScoreConfig({ mc: 4.0, tf: 4.0, sa: 2.0, essay: 0.0 });
                    setIsEnglishExam(true);
                  }}
                  className={`px-3 py-1.5 font-semibold rounded-lg border transition-all flex items-center space-x-1 ${
                    isEnglishExam && scoreConfig.mc === 4.0 && scoreConfig.tf === 4.0 && scoreConfig.sa === 2.0 && scoreConfig.essay === 0.0
                      ? 'bg-blue-100 border-blue-400 text-blue-800 shadow-sm font-bold'
                      : 'bg-slate-200 border-slate-300 hover:bg-slate-300 text-slate-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Đề Tin học bằng tiếng Anh (4đ MCQ + 4đ Đúng/Sai + 2đ Trả lời ngắn)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label htmlFor="mc" className="block text-sm font-medium text-gray-700">TNKQ: Nhiều lựa chọn</label>
                    <input type="number" name="mc" id="mc" value={scoreConfig.mc} onChange={handleScoreChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2" step="0.25" min="0"/>
                </div>
                <div>
                    <label htmlFor="tf" className="block text-sm font-medium text-gray-700">TNKQ: Đúng - Sai</label>
                    <input type="number" name="tf" id="tf" value={scoreConfig.tf} onChange={handleScoreChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2" step="0.25" min="0"/>
                </div>
                 <div>
                    <label htmlFor="sa" className="block text-sm font-medium text-gray-700">TNKQ: Trả lời ngắn</label>
                    <input type="number" name="sa" id="sa" value={scoreConfig.sa} onChange={handleScoreChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2" step="0.25" min="0"/>
                </div>
            </div>
             <div className="mt-4 text-right">
                <span className={`text-sm font-bold ${totalScore === 10 ? 'text-green-600' : 'text-red-600'}`}>
                    Tổng điểm: {totalScore.toFixed(2)}/10
                </span>
            </div>
        </div>

        <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-800 mb-4 text-center">3. Mức độ phân hóa</h2>
            <div className="flex justify-center gap-4 flex-wrap">
                {['Cơ bản', 'Nâng cao', 'HSG'].map(level => (
                    <button 
                        key={level}
                        onClick={() => handleDifficultyChange(level)}
                        className={`px-6 py-2 rounded-lg font-semibold transition-all duration-200 ${
                            difficulty === level 
                                ? 'bg-amber-600 text-white shadow-md' 
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        {level === 'Cơ bản' && 'Cơ bản (Đại trà)'}
                        {level === 'Nâng cao' && 'Nâng cao (Phân hóa)'}
                        {level === 'HSG' && 'Học sinh giỏi (HSG)'}
                    </button>
                ))}
            </div>
            <p className="text-xs text-center text-gray-500 mt-2">
                {difficulty === 'Cơ bản' && 'Đề kiểm tra chuẩn kiến thức, kỹ năng cơ bản theo chương trình GDPT.'}
                {difficulty === 'Nâng cao' && 'Tăng cường các câu hỏi vận dụng, tư duy phân tích và giải quyết vấn đề.'}
                {difficulty === 'HSG' && 'Đề thi chọn lọc học sinh giỏi, câu hỏi chuyên sâu, thuật toán và bài toán phức hợp.'}
            </p>
        </div>

        <div>
            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-2">
              <h2 className="text-xl font-bold text-slate-800">4. Chọn các bài học cho đề thi ({subject})</h2>
              <div className="space-x-2">
                <button 
                    onClick={handleSelectAll}
                    className="px-3 py-1 bg-blue-500 text-white rounded-md text-xs font-semibold hover:bg-blue-600 transition"
                >
                    Chọn tất cả
                </button>
                <button 
                    onClick={handleDeselectAll}
                    className="px-3 py-1 bg-gray-500 text-white rounded-md text-xs font-semibold hover:bg-gray-600 transition"
                >
                    Bỏ chọn tất cả
                </button>
              </div>
            </div>
          <div className="space-y-4 max-h-96 overflow-y-auto border border-gray-200 p-4 rounded-lg">
            {currentCurriculum.length > 0 ? (
                currentCurriculum.map((topic, topicIdx) => (
                  <div key={topic.topicName || topicIdx} className="border-b border-gray-200 pb-3 last:border-b-0">
                    <h3 className="font-bold text-md text-slate-700 mb-2">{topic.topicName}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-2">
                      {topic.units.map(unit => (
                        <div key={unit.name} className="flex items-center">
                          <input
                            type="checkbox"
                            id={unit.name}
                            checked={selectedLessons.includes(unit.name)}
                            onChange={() => handleCheckboxChange(unit.name)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label htmlFor={unit.name} className="ml-2 text-sm text-gray-600">
                            {unit.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
            ) : (
                <p className="text-gray-500 text-center py-4">Vui lòng chọn ít nhất một khối lớp để hiển thị danh sách bài học.</p>
            )}
          </div>
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={handleSubmit}
            className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-bold text-lg rounded-xl shadow-lg transition transform hover:-translate-y-0.5"
          >
            Tạo Ma Trận Đề Kiểm Tra ({subject})
          </button>
        </div>
      </div>
    </div>
  );
};

export default SelectionScreen;
