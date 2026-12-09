
import React, { useEffect, useState } from 'react';
import ExamMatrixTable from './components/ExamMatrixTable';
import SelectionScreen from './components/SelectionScreen';
import LoginScreen from './components/LoginScreen';
import GeminiKeyModal from './components/GeminiKeyModal';
import { KeyRound, LogOut, Shuffle } from 'lucide-react';
import { 
  allGradesData, 
  allGradesChemistryData, 
  allGradesMathData, 
  allGradesPhysicsData, 
  allGradesBiologyData 
} from './constants/matrixData';
import { Topic, CellData, MatrixTotals, TotalRow, KnowledgeUnit, ScoreConfig } from './types';
import { asBlob } from 'html-docx-js-typescript';
import { saveAs } from 'file-saver';
import { MathRenderer } from './components/MathRenderer';
import { renderLatexInHtml, cleanLatexCodeBlocks, cleanSvgCodeBlocks, formatCodeBlocks, formatTestHtmlForWord } from './services/latexService';
import { 
  exportSpecificationToExcel, 
  exportMatrixToExcel, 
  buildStandardMatrixFromTopics, 
  exportAnswerKeyToExcel, 
  ParsedAnswers, 
  extractAnswersFromHtml,
  shufflePart2StatementsInHtml
} from './services/excelExportService';
import { generateSpecificationFromMatrix } from './services/specificationService';

// Declares libraries from CDN script for TypeScript
declare const XLSX: any;
declare const jspdf: any;
declare const html2canvas: any;

const toRoman = (num: number): string => {
    const map = [
        { value: 1000, symbol: 'M' }, { value: 900, symbol: 'CM' },
        { value: 500, symbol: 'D' }, { value: 400, symbol: 'CD' },
        { value: 100, symbol: 'C' }, { value: 90, symbol: 'XC' },
        { value: 50, symbol: 'L' }, { value: 40, symbol: 'XL' },
        { value: 10, symbol: 'X' }, { value: 9, symbol: 'IX' },
        { value: 5, symbol: 'V' }, { value: 4, symbol: 'IV' },
        { value: 1, symbol: 'I' },
    ];
    let result = '';
    for (const { value, symbol } of map) {
        while (num >= value) {
            result += symbol;
            num -= value;
        }
    }
    return result;
};

interface ApiRequestError extends Error {
  status?: number;
  code?: string;
}

const maskApiKeyDisplay = (apiKey: string): string => {
  if (apiKey.length <= 10) return '••••••••';
  return `${apiKey.slice(0, 6)}••••••${apiKey.slice(-4)}`;
};

const callGeminiApiOnce = async (
  endpoint: '/api/gemini/generate' | '/api/gemini/translate',
  prompt: string,
  userApiKey: string,
  apiMode: 'standard' | 'vertex' = 'standard',
  apiModel?: string,
  apiVersion?: 'default' | 'v1beta'
): Promise<string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Gemini-Api-Key': userApiKey,
    'X-Gemini-Api-Mode': apiMode,
  };
  if (apiModel) {
    headers['X-Gemini-Model'] = apiModel;
  }
  if (apiVersion) {
    headers['X-Gemini-Api-Version'] = apiVersion;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const serverMessage =
      payload && typeof payload.error === 'string' && payload.error.trim()
        ? payload.error
        : response.status === 504
          ? 'Máy chủ xử lý quá thời gian cho phép (504). Vui lòng thử lại (nên chọn tạo 1 đề/lần).'
          : `Lỗi máy chủ (${response.status}). Vui lòng thử lại.`;
    const err = new Error(serverMessage) as ApiRequestError;
    err.status = response.status;
    err.code = typeof payload?.code === 'string' ? payload.code : response.status === 504 ? 'TIMEOUT' : undefined;
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/x-ndjson') && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    const processLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line) return;
      let parsed: { t?: unknown; error?: unknown; code?: unknown } | null = null;
      try {
        parsed = JSON.parse(line);
      } catch {
        return;
      }
      if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        const err = new Error(parsed.error) as ApiRequestError;
        err.code = typeof parsed.code === 'string' ? parsed.code : undefined;
        throw err;
      }
      if (parsed && typeof parsed.t === 'string') {
        fullText += parsed.t;
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          processLine(line);
        }
      }
      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          processLine(buffer);
        }
        break;
      }
    }

    return fullText;
  }

  const payload = await response.json().catch(() => null);
  return typeof payload?.text === 'string' ? payload.text : '';
};

const callGeminiApi = async (
  endpoint: '/api/gemini/generate' | '/api/gemini/translate',
  prompt: string,
  userApiKey: string,
  apiMode: 'standard' | 'vertex' = 'standard',
  apiModel?: string,
  apiVersion?: 'default' | 'v1beta',
  onStatus?: (message: string) => void
): Promise<string> => {
  try {
    return await callGeminiApiOnce(endpoint, prompt, userApiKey, apiMode, apiModel, apiVersion);
  } catch (error) {
    const apiErr = error as ApiRequestError;
    const isTransient =
      apiErr?.status === 503 ||
      apiErr?.status === 504 ||
      apiErr?.code === 'SERVICE_UNAVAILABLE' ||
      apiErr?.code === 'TIMEOUT';
    if (!isTransient) {
      throw error;
    }
    onStatus?.('Dịch vụ Gemini đang bận, hệ thống đang tự động thử lại...');
    await new Promise((resolve) => setTimeout(resolve, 2500));
    return await callGeminiApiOnce(endpoint, prompt, userApiKey, apiMode, apiModel, apiVersion);
  }
};

const App: React.FC = () => {
  // Strictly in-memory personal Gemini API key (never stored in localStorage or server DB)
  const [userApiKey, setUserApiKey] = useState<string | null>(null);
  const [userApiMode, setUserApiMode] = useState<'standard' | 'vertex'>('standard');
  const [userApiModel, setUserApiModel] = useState<string | undefined>(undefined);
  const [userApiVersion, setUserApiVersion] = useState<'default' | 'v1beta' | undefined>(undefined);
  const [hasEnteredApp, setHasEnteredApp] = useState<boolean>(false);
  const [entryNotice, setEntryNotice] = useState<string | null>(null);
  const [isGeminiKeyModalOpen, setIsGeminiKeyModalOpen] = useState<boolean>(false);

  const [matrixData, setMatrixData] = useState<Topic[] | null>(null);
  const [matrixTotals, setMatrixTotals] = useState<MatrixTotals | null>(null);
  const [scoreConfig, setScoreConfig] = useState<ScoreConfig | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string>('Tin học');
  const [scoresPerQuestion, setScoresPerQuestion] = useState<{ mc: number; tf: number; sa: number }>({ mc: 0, tf: 0, sa: 0 });

  const [isGeneratingTest, setIsGeneratingTest] = useState<boolean>(false);
  const [generationProgress, setGenerationProgress] = useState<string>('');
  const [generatedTests, setGeneratedTests] = useState<(string | null)[]>([]);
  const [generatedAnswerKeys, setGeneratedAnswerKeys] = useState<ParsedAnswers[]>([]);
  const [currentTestIndex, setCurrentTestIndex] = useState<number>(0);
  const [numberOfTestsToGenerate, setNumberOfTestsToGenerate] = useState<number>(1);
  const [generationError, setGenerationError] = useState<string | null>(null);
  
  const [generatedEnglishTests, setGeneratedEnglishTests] = useState<(string | null)[]>([]);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [examLanguage, setExamLanguage] = useState<'bilingual' | 'vi' | 'en'>('bilingual');
  const [displayLanguage, setDisplayLanguage] = useState<'bilingual' | 'vi' | 'en'>('bilingual');
  
  const [isGeneratingDocx, setIsGeneratingDocx] = useState<boolean>(false);

  // Clean up legacy localStorage auth flags from older versions
  useEffect(() => {
    try {
      localStorage.removeItem('app_authenticated');
      localStorage.removeItem('is_admin');
      localStorage.removeItem('app_custom_password');
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }, []);

  const handleApiKeyVerified = (
    apiKey: string,
    apiMode: 'standard' | 'vertex' = 'standard',
    apiModel?: string,
    apiVersion?: 'default' | 'v1beta'
  ) => {
    setUserApiKey(apiKey);
    setUserApiMode(apiMode);
    setUserApiModel(apiModel);
    setUserApiVersion(apiVersion);
    setHasEnteredApp(true);
    setEntryNotice(null);
    setGenerationError(null);
  };

  const handleExitAndClearKey = () => {
    setUserApiKey(null);
    setUserApiMode('standard');
    setUserApiModel(undefined);
    setUserApiVersion(undefined);
    setHasEnteredApp(false);
    setIsGeminiKeyModalOpen(false);
    setGenerationError(null);
    setEntryNotice('Đã xóa Gemini API Key khỏi phiên làm việc hiện tại.');
  };

  const calculateAllTotals = (data: Topic[]): MatrixTotals => {
    const initialTotalRow: TotalRow = {
        mc: { know: 0, understand: 0, apply: 0 },
        tf: { know: 0, understand: 0, apply: 0 },
        sa: { know: 0, understand: 0, apply: 0 },
        essay: { know: 0, understand: 0, apply: 0 },
        total: { know: 0, understand: 0, apply: 0 },
        scorePercentage: ''
    };

    const totalQuestions: TotalRow = JSON.parse(JSON.stringify(initialTotalRow));
    const totalScores: TotalRow = JSON.parse(JSON.stringify(initialTotalRow));

    const questionTypes: (keyof KnowledgeUnit['levels'])[] = ['mc', 'tf', 'sa', 'essay'];
    const cognitiveLevels: (keyof KnowledgeUnit['levels']['mc'])[] = ['know', 'understand', 'apply'];

    data.forEach(topic => {
        topic.units.forEach(unit => {
            questionTypes.forEach(qType => {
                cognitiveLevels.forEach(cLevel => {
                    if (unit.levels[qType] && unit.levels[qType][cLevel]) {
                        const cell = unit.levels[qType][cLevel];
                        (totalQuestions[qType][cLevel] as number) += cell.questions;
                        (totalScores[qType][cLevel] as number) += cell.score;
                    }
                });
            });
        });
    });
    
    cognitiveLevels.forEach(cLevel => {
        questionTypes.forEach(qType => {
            (totalQuestions.total[cLevel] as number) += totalQuestions[qType][cLevel] as number;
            (totalScores.total[cLevel] as number) += totalScores[qType][cLevel] as number;
        });
    });

    const grandTotalScore = (totalScores.total.know as number) + (totalScores.total.understand as number) + (totalScores.total.apply as number);
    const percentage: TotalRow = JSON.parse(JSON.stringify(initialTotalRow));

    questionTypes.forEach(qType => {
        cognitiveLevels.forEach(cLevel => {
            const score = totalScores[qType][cLevel] as number;
            percentage[qType][cLevel] = grandTotalScore > 0 ? `${Math.round((score / grandTotalScore) * 100)}%` : '0%';
        });
    });
    cognitiveLevels.forEach(cLevel => {
        const score = totalScores.total[cLevel] as number;
        percentage.total[cLevel] = grandTotalScore > 0 ? `${Math.round((score / grandTotalScore) * 100)}%` : '0%';
    });

    totalScores.scorePercentage = grandTotalScore.toFixed(2);
    percentage.scorePercentage = grandTotalScore > 0 ? '100%' : '0%';
    
    return { totalQuestions, totalScores, percentage };
  };

  const handleGenerateMatrix = (
    selectedLessons: string[],
    newScoreConfig: ScoreConfig,
    grade: string,
    difficulty: string,
    subject: string = 'Tin học',
    isEnglishExam: boolean = true
  ) => {
    if (selectedLessons.length === 0) return;
    setSelectedSubject(subject);
    setExamLanguage('bilingual');
    setDisplayLanguage('bilingual');
    let curriculumDataSource = allGradesData;
    if (subject === 'Hóa học') curriculumDataSource = allGradesChemistryData;
    else if (subject === 'Toán học') curriculumDataSource = allGradesMathData;
    else if (subject === 'Vật lí') curriculumDataSource = allGradesPhysicsData;
    else if (subject === 'Sinh học') curriculumDataSource = allGradesBiologyData;
    let fullCurriculum: any[] = [];
    if (grade.includes('10')) fullCurriculum = [...fullCurriculum, ...(curriculumDataSource['10']?.map(t => ({...t, topicName: `[Lớp 10] ${t.topicName}`})) || [])];
    if (grade.includes('11')) fullCurriculum = [...fullCurriculum, ...(curriculumDataSource['11']?.map(t => ({...t, topicName: `[Lớp 11] ${t.topicName}`})) || [])];

    const totalMcQuestions = newScoreConfig.mc > 0 ? Math.round(newScoreConfig.mc / 0.25) : 0;
    const totalTfQuestions = newScoreConfig.tf > 0 ? Math.round(newScoreConfig.tf / 0.25) : 0;
    const totalSaQuestions = newScoreConfig.sa > 0 ? Math.round(newScoreConfig.sa / 0.5) : 0;

    const mcScorePerQuestion = totalMcQuestions > 0 ? newScoreConfig.mc / totalMcQuestions : 0.25;
    const tfScorePerQuestion = totalTfQuestions > 0 ? newScoreConfig.tf / totalTfQuestions : 0.25;
    const saScorePerQuestion = totalSaQuestions > 0 ? newScoreConfig.sa / totalSaQuestions : 0.5;
    
    setScoresPerQuestion({ mc: mcScorePerQuestion, tf: tfScorePerQuestion, sa: saScorePerQuestion });

    const distributeWithRounding = (total: number, ratios: { know: number; understand: number; apply: number }) => {
        if (total === 0) return { know: 0, understand: 0, apply: 0 };
        const know = Math.round(total * ratios.know);
        const understand = Math.round(total * ratios.understand);
        const apply = total - know - understand;
        return { know, understand, apply };
    };

    // Chuẩn cấu trúc đề kiểm tra:
    // - Phần I (Nhiều lựa chọn, 4.0đ - 16 câu, 0.25đ/câu): 8 Biết (2.0đ), 4 Hiểu (1.0đ), 4 Vận dụng (1.0đ)
    // - Phần II (Đúng/Sai, 4.0đ - 4 câu x 4 ý = 16 ý, 0.25đ/ý): 6 Biết (1.5đ), 6 Hiểu (1.5đ), 4 Vận dụng (1.0đ)
    // - Phần III (Trả lời ngắn, 2.0đ - 4 câu, 0.5đ/câu): 1 Biết (0.5đ), 1 Hiểu (0.5đ), 2 Vận dụng (1.0đ)
    // -> Tổng cộng: 4.0đ Biết (40%), 3.0đ Hiểu (30%), 3.0đ Vận dụng (30%) = 10.0đ (100%)
    const isStandard442 = totalMcQuestions === 16 && totalTfQuestions === 16 && totalSaQuestions === 4;
    const hasThreePointSection = newScoreConfig.essay === 3.0 || newScoreConfig.sa === 3.0;

    let mcDist = { know: 12, understand: 6, apply: 6 };
    if (isStandard442 || (totalMcQuestions === 16 && hasThreePointSection)) {
        mcDist = { know: 8, understand: 4, apply: 4 };
    } else if (totalMcQuestions === 20 && hasThreePointSection) {
        mcDist = { know: 10, understand: 5, apply: 5 };
    } else if (totalMcQuestions !== 24) {
        if (difficulty === 'HSG') {
            mcDist = { know: Math.round(totalMcQuestions * 0.2), understand: Math.round(totalMcQuestions * 0.4), apply: totalMcQuestions - Math.round(totalMcQuestions * 0.2) - Math.round(totalMcQuestions * 0.4) };
        } else {
            mcDist = distributeWithRounding(totalMcQuestions, { know: 0.5, understand: 0.25, apply: 0.25 });
        }
    }
    
    let tfDist = { know: 4, understand: 6, apply: 6 };
    if (isStandard442) {
        tfDist = { know: 6, understand: 6, apply: 4 };
    } else if (totalTfQuestions === 12 && hasThreePointSection) {
        tfDist = { know: 4, understand: 4, apply: 4 };
    } else if (totalTfQuestions === 8 && hasThreePointSection) {
        tfDist = { know: 2, understand: 3, apply: 3 };
    } else if (totalTfQuestions !== 16) {
        tfDist = distributeWithRounding(totalTfQuestions, { know: 0.25, understand: 0.375, apply: 0.375 });
    }

    const saDist = isStandard442
      ? { know: 1, understand: 1, apply: 2 }
      : distributeWithRounding(totalSaQuestions, { know: 0.33, understand: 0.33, apply: 0.34 });

    const essayDist = { know: 0, understand: 0, apply: 0 };
    const essayScoreDist = { know: 0, understand: 0, apply: 0 };
    if (newScoreConfig.essay > 0) {
        if (newScoreConfig.essay === 3 || newScoreConfig.essay === 3.0) {
            // Chuẩn 3 câu Tự luận: 1 câu Biết (1.0đ), 1 câu Hiểu (1.0đ), 1 câu Vận dụng (1.0đ)
            essayDist.know = 1;
            essayScoreDist.know = 1.0;
            essayDist.understand = 1;
            essayScoreDist.understand = 1.0;
            essayDist.apply = 1;
            essayScoreDist.apply = 1.0;
        } else if (newScoreConfig.essay <= 1.5) {
            essayDist.apply = 1;
            essayScoreDist.apply = newScoreConfig.essay;
        } else {
            essayDist.understand = 1;
            essayScoreDist.understand = 1.0;
            essayDist.apply = 1;
            essayScoreDist.apply = newScoreConfig.essay - 1.0;
        }
    }

    const questionPlan = { mc: mcDist, tf: tfDist, sa: saDist, essay: essayDist };
    const lessonDistribution: { [lessonName: string]: any } = {};
    selectedLessons.forEach(lesson => {
        lessonDistribution[lesson] = JSON.parse(JSON.stringify(fullCurriculum[0].units[0].levels));
         Object.keys(lessonDistribution[lesson]).forEach(qType => {
            Object.keys(lessonDistribution[lesson][qType]).forEach(cLevel => {
                lessonDistribution[lesson][qType][cLevel] = { questions: 0, score: 0 };
            });
        });
    });
    
    const lessonCount = selectedLessons.length;
    
    // Phân bổ câu hỏi theo tỷ lệ đều, cân đối giữa các bài học được chọn
    const balancedDistribute = (qType: string, cLevel: 'know' | 'understand' | 'apply', total: number, offset: number = 0) => {
        if (lessonCount === 0 || total <= 0) return;
        for (let i = 0; i < total; i++) {
            const lessonIndex = (offset + i) % lessonCount;
            const lessonName = selectedLessons[lessonIndex];
            lessonDistribution[lessonName][qType][cLevel].questions++;
        }
    };
    
    // Phân bổ Dạng 1 (Nhiều lựa chọn)
    balancedDistribute('mc', 'know', questionPlan.mc.know, 0);
    balancedDistribute('mc', 'understand', questionPlan.mc.understand, 1);
    balancedDistribute('mc', 'apply', questionPlan.mc.apply, 2);

    // Phân bổ Dạng 2 (Đúng - Sai)
    if (totalTfQuestions === 16 && isStandard442 && lessonCount >= 1) {
        // 4 câu D2 (mỗi câu 4 ý, tổng 6 Biết - 6 Hiểu - 4 Vận dụng): chia trọn vẹn từng câu 4 ý vào các bài học
        const tfQuestionTemplates = [
            { know: 2, understand: 1, apply: 1 },
            { know: 2, understand: 1, apply: 1 },
            { know: 1, understand: 2, apply: 1 },
            { know: 1, understand: 2, apply: 1 },
        ];
        tfQuestionTemplates.forEach((tpl, qIdx) => {
            const lessonName = selectedLessons[qIdx % lessonCount];
            lessonDistribution[lessonName].tf.know.questions += tpl.know;
            lessonDistribution[lessonName].tf.understand.questions += tpl.understand;
            lessonDistribution[lessonName].tf.apply.questions += tpl.apply;
        });
    } else if (totalTfQuestions === 12 && lessonCount >= 3) {
        // 3 câu D2 (mỗi câu 4 ý): chia trọn vẹn từng câu cho 3 bài học
        const l1 = selectedLessons[0];
        const l2 = selectedLessons[1];
        const l3 = selectedLessons[2];
        // Câu D2 thứ 1: 4 ý (2 Biết, 1 Hiểu, 1 Vận dụng)
        lessonDistribution[l1].tf.know.questions += 2;
        lessonDistribution[l1].tf.understand.questions += 1;
        lessonDistribution[l1].tf.apply.questions += 1;
        // Câu D2 thứ 2: 4 ý (1 Biết, 2 Hiểu, 1 Vận dụng)
        lessonDistribution[l2].tf.know.questions += 1;
        lessonDistribution[l2].tf.understand.questions += 2;
        lessonDistribution[l2].tf.apply.questions += 1;
        // Câu D2 thứ 3: 4 ý (1 Biết, 1 Hiểu, 2 Vận dụng)
        lessonDistribution[l3].tf.know.questions += 1;
        lessonDistribution[l3].tf.understand.questions += 1;
        lessonDistribution[l3].tf.apply.questions += 2;
    } else if (totalTfQuestions === 12 && lessonCount === 2) {
        const l1 = selectedLessons[0];
        const l2 = selectedLessons[1];
        // Bài 1 (2 câu = 8 ý: 3 Biết, 2 Hiểu, 3 Vận dụng)
        lessonDistribution[l1].tf.know.questions += 3;
        lessonDistribution[l1].tf.understand.questions += 2;
        lessonDistribution[l1].tf.apply.questions += 3;
        // Bài 2 (1 câu = 4 ý: 1 Biết, 2 Hiểu, 1 Vận dụng)
        lessonDistribution[l2].tf.know.questions += 1;
        lessonDistribution[l2].tf.understand.questions += 2;
        lessonDistribution[l2].tf.apply.questions += 1;
    } else if (totalTfQuestions === 8 && lessonCount >= 2) {
        // 2 câu D2 (mỗi câu 4 ý): chia đều thành từng cụm câu trọn vẹn cho các bài
        const l1 = selectedLessons[0];
        const l2 = selectedLessons[1 % lessonCount];
        // Câu D2 thứ 1 (4 ý: 1 Biết, 1 Hiểu, 2 Vận dụng)
        lessonDistribution[l1].tf.know.questions += 1;
        lessonDistribution[l1].tf.understand.questions += 1;
        lessonDistribution[l1].tf.apply.questions += 2;
        // Câu D2 thứ 2 (4 ý: 1 Biết, 2 Hiểu, 1 Vận dụng)
        lessonDistribution[l2].tf.know.questions += 1;
        lessonDistribution[l2].tf.understand.questions += 2;
        lessonDistribution[l2].tf.apply.questions += 1;
    } else {
        balancedDistribute('tf', 'know', questionPlan.tf.know, 0);
        balancedDistribute('tf', 'understand', questionPlan.tf.understand, 1);
        balancedDistribute('tf', 'apply', questionPlan.tf.apply, 2);
    }

    balancedDistribute('sa', 'know', questionPlan.sa.know, 0);
    balancedDistribute('sa', 'understand', questionPlan.sa.understand, 1);
    balancedDistribute('sa', 'apply', questionPlan.sa.apply, 2);

    selectedLessons.forEach(lessonName => {
        const dist = lessonDistribution[lessonName];
        dist.mc.know.score = dist.mc.know.questions * mcScorePerQuestion;
        dist.mc.understand.score = dist.mc.understand.questions * mcScorePerQuestion;
        dist.mc.apply.score = dist.mc.apply.questions * mcScorePerQuestion;
        dist.tf.know.score = dist.tf.know.questions * tfScorePerQuestion;
        dist.tf.understand.score = dist.tf.understand.questions * tfScorePerQuestion;
        dist.tf.apply.score = dist.tf.apply.questions * tfScorePerQuestion;
        dist.sa.know.score = dist.sa.know.questions * saScorePerQuestion;
        dist.sa.understand.score = dist.sa.understand.questions * saScorePerQuestion;
        dist.sa.apply.score = dist.sa.apply.questions * saScorePerQuestion;
    });

    let lessonIndex = 0;
    if (newScoreConfig.essay > 0) {
        if (essayDist.know > 0) {
            const lessonName = selectedLessons[lessonIndex];
            lessonDistribution[lessonName].essay.know.questions += essayDist.know;
            lessonDistribution[lessonName].essay.know.score += essayScoreDist.know;
            lessonIndex = (lessonIndex + 1) % lessonCount;
        }
        if (essayDist.understand > 0) {
            const lessonName = selectedLessons[lessonIndex];
            lessonDistribution[lessonName].essay.understand.questions += essayDist.understand;
            lessonDistribution[lessonName].essay.understand.score += essayScoreDist.understand;
            lessonIndex = (lessonIndex + 1) % lessonCount;
        }
        if (essayDist.apply > 0) {
            const lessonName = selectedLessons[lessonIndex];
            lessonDistribution[lessonName].essay.apply.questions += essayDist.apply;
            lessonDistribution[lessonName].essay.apply.score += essayScoreDist.apply;
            lessonIndex = (lessonIndex + 1) % lessonCount;
        }
    }

    const generatedMatrixData = fullCurriculum.map(topic => ({
        ...topic,
        units: topic.units
            .filter(unit => selectedLessons.includes(unit.name))
            .map(unit => ({
                ...unit,
                levels: lessonDistribution[unit.name]
            }))
    })).filter(topic => topic.units.length > 0);

    const newTotals = calculateAllTotals(generatedMatrixData);
    setMatrixData(generatedMatrixData);
    setMatrixTotals(newTotals);
    setScoreConfig(newScoreConfig);
    setSelectedGrade(grade);
    setSelectedDifficulty(difficulty);
  };
  
  const handleMatrixCellChange = (
    topicIndex: number,
    unitIndex: number,
    qType: keyof KnowledgeUnit['levels'],
    cLevel: keyof KnowledgeUnit['levels']['mc'],
    newQuestionCount: number
  ) => {
    if (!matrixData) return;
    const newMatrixData = JSON.parse(JSON.stringify(matrixData));
    const unit = newMatrixData[topicIndex].units[unitIndex];
    const cell = unit.levels[qType][cLevel];
    const oldQuestionCount = cell.questions;
    cell.questions = newQuestionCount;

    if (qType === 'mc' || qType === 'tf' || qType === 'sa') {
        cell.score = newQuestionCount * scoresPerQuestion[qType];
    } else if (qType === 'essay') {
        if (oldQuestionCount > 0) {
            const scorePerExistingQuestion = cell.score / oldQuestionCount;
            cell.score = newQuestionCount * scorePerExistingQuestion;
        } else if (newQuestionCount > 0) {
            cell.score = newQuestionCount * 1.0;
        } else {
            cell.score = 0;
        }
    }
    setMatrixData(newMatrixData);
    setMatrixTotals(calculateAllTotals(newMatrixData));
  };

  const handleBackToSelection = () => {
    setMatrixData(null);
    setMatrixTotals(null);
    setScoreConfig(null);
    setSelectedGrade(null);
    setGeneratedTests([]);
    setGeneratedEnglishTests([]);
    setNumberOfTestsToGenerate(1);
    setCurrentTestIndex(0);
    setDisplayLanguage('vi');
    setGenerationError(null);
  };

  const handleExportSpecification = async () => {
    if (!matrixData || !selectedGrade) return;
    try {
      await exportSpecificationToExcel(matrixData, selectedGrade, scoreConfig || undefined);
    } catch (e) {
      console.error("Lỗi xuất Excel Bản đặc tả:", e);
      setGenerationError("Có lỗi xảy ra khi xuất Excel Bản đặc tả.");
    }
  };

  const handleExportSpecificationDocx = async () => {
    if (!matrixData) return;
    setIsGeneratingDocx(true);
    try {
      const specSummary = generateSpecificationFromMatrix(matrixData);
      const gradeStr = Array.isArray(selectedGrade) ? selectedGrade.join(', ') : (selectedGrade || '10, 11');
      const rowsHtml = specSummary.rows.map(item => {
        let reqHtml = '';
        if (item.requirements.know) {
          reqHtml += `<p style="margin: 0 0 4px 0;"><b>Nhận biết – </b>${item.requirements.know}</p>`;
        }
        if (item.requirements.understand) {
          reqHtml += `<p style="margin: 0 0 4px 0;"><b>Thông hiểu – </b>${item.requirements.understand}</p>`;
        }
        if (item.requirements.apply) {
          reqHtml += `<p style="margin: 0 0 4px 0;"><b>Vận dụng – </b>${item.requirements.apply.replace(/\n/g, '<br/>')}</p>`;
        }
        if (item.requirements.advancedApply) {
          reqHtml += `<p style="margin: 0 0 4px 0;"><b>Vận dụng cao – </b>${item.requirements.advancedApply}</p>`;
        }

        const knowFormatted = item.knowQuestions ? item.knowQuestions.replace(/\n/g, '<br/>') : '';
        const understandFormatted = item.understandQuestions ? item.understandQuestions.replace(/\n/g, '<br/>') : '';
        const applyFormatted = item.applyQuestions ? item.applyQuestions.replace(/\n/g, '<br/>') : '';

        return `
          <tr>
            <td style="border: 1px solid #000; padding: 6px; text-align: center; vertical-align: top; font-weight: bold;">${item.stt.replace(/\n/g, '<br/>')}</td>
            <td style="border: 1px solid #000; padding: 6px; vertical-align: top; font-weight: bold;">${item.topic.replace(/\n/g, '<br/>')}</td>
            <td style="border: 1px solid #000; padding: 6px; vertical-align: top;">${item.unit.replace(/\n/g, '<br/>')}</td>
            <td style="border: 1px solid #000; padding: 6px; vertical-align: top; font-size: 11pt;">${reqHtml}</td>
            <td style="border: 1px solid #000; padding: 6px; text-align: center; vertical-align: top; font-size: 11pt;">${knowFormatted}</td>
            <td style="border: 1px solid #000; padding: 6px; text-align: center; vertical-align: top; font-size: 11pt;">${understandFormatted}</td>
            <td style="border: 1px solid #000; padding: 6px; text-align: center; vertical-align: top; font-size: 11pt;">${applyFormatted}</td>
          </tr>
        `;
      }).join('');

      const htmlString = `<!DOCTYPE html>
      <html lang="vi">
      <head>
          <meta charset="UTF-8">
          <title>Bản đặc tả đề thi đánh giá năng lực</title>
          <style>
              body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.3; color: black; }
              table { width: 100%; border-collapse: collapse; margin-top: 15px; }
              th { border: 1px solid #000; padding: 6px; background-color: #f2f2f2; text-align: center; font-weight: bold; }
              td { border: 1px solid #000; padding: 6px; }
              h3 { font-size: 15pt; font-weight: bold; text-align: center; margin-bottom: 4px; text-transform: uppercase; }
              h4 { font-size: 13pt; font-weight: bold; text-align: center; margin-top: 0; margin-bottom: 4px; text-transform: uppercase; }
              p.sub { text-align: center; font-size: 11pt; margin-top: 0; margin-bottom: 12px; }
          </style>
      </head>
      <body>
          <h3>BẢN ĐẶC TẢ ĐỀ THI ĐÁNH GIÁ NĂNG LỰC</h3>
          <h4>MÔN TIN HỌC LỚP ${gradeStr}</h4>
          <p class="sub"><b>NĂM HỌC 2025-2026</b></p>
          
          <table>
              <thead>
                  <tr>
                      <th rowspan="2" style="width: 45px;">TT</th>
                      <th rowspan="2" style="width: 140px;">Chương/Chủ đề</th>
                      <th rowspan="2" style="width: 150px;">Nội dung/Đơn vị kiến thức</th>
                      <th rowspan="2">Mức độ đánh giá</th>
                      <th colspan="3">Số câu hỏi theo các mức độ nhận thức</th>
                  </tr>
                  <tr>
                      <th style="width: 70px;">Biết</th>
                      <th style="width: 70px;">Hiểu</th>
                      <th style="width: 70px;">Vận dụng</th>
                  </tr>
              </thead>
              <tbody>
                  ${rowsHtml}
                  <tr style="font-weight: bold; background-color: #f0f0f0;">
                      <td colspan="4" style="text-align: left; padding-left: 15px; font-weight: bold; text-transform: uppercase;">Tổng</td>
                      <td style="text-align: center; font-weight: bold;">${specSummary.totalKnow}</td>
                      <td style="text-align: center; font-weight: bold;">${specSummary.totalUnderstand}</td>
                      <td style="text-align: center; font-weight: bold;">${specSummary.totalApply}</td>
                  </tr>
                  <tr style="font-weight: bold; background-color: #f0f0f0;">
                      <td colspan="4" style="text-align: left; padding-left: 15px; font-weight: bold; text-transform: uppercase;">Tỉ lệ</td>
                      <td style="text-align: center; font-weight: bold;">${specSummary.percentKnow}</td>
                      <td style="text-align: center; font-weight: bold;">${specSummary.percentUnderstand}</td>
                      <td style="text-align: center; font-weight: bold;">${specSummary.percentApply}</td>
                  </tr>
              </tbody>
          </table>
      </body>
      </html>`;

      const blob = await asBlob(htmlString, { orientation: 'landscape', margins: { top: 720, right: 720, bottom: 720, left: 720 } });
      const filenameGrade = Array.isArray(selectedGrade) ? selectedGrade.join('_') : (selectedGrade || '10_11');
      saveAs(blob as Blob, `Ban_Dac_Ta_TinHoc_${filenameGrade}.docx`);
    } catch (error) {
      console.error("Lỗi xuất bản đặc tả Word:", error);
      setGenerationError("Lỗi xuất bản đặc tả Word.");
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  const handleExportToExcel = async () => {
    if (!matrixData || !matrixTotals || !scoreConfig || !selectedGrade) return;
    try {
      await exportMatrixToExcel(matrixData, matrixTotals, scoreConfig, selectedGrade);
    } catch (e) {
      console.error("Lỗi xuất Excel Ma trận:", e);
      setGenerationError("Có lỗi xảy ra khi xuất Excel Ma trận.");
    }
  };

  const handleExportMatrixDocx = async () => {
    if (!matrixData || !selectedGrade) return;
    setIsGeneratingDocx(true);
    try {
      const stdData = buildStandardMatrixFromTopics(matrixData);
      const t1 = stdData.table1;
      const t2 = stdData.table2;
      const gradeStr = Array.isArray(selectedGrade) ? selectedGrade.join(', ') : selectedGrade;

      const htmlString = `<!DOCTYPE html>
      <html lang="vi">
      <head>
          <meta charset="UTF-8">
          <title>Ma trận đề thi chuẩn Bộ GD&ĐT</title>
          <style>
              body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.3; color: black; }
              table { width: 100%; border-collapse: collapse; margin-top: 10px; }
              th { border: 1px solid #000; padding: 5px; background-color: #f2f2f2; text-align: center; font-weight: bold; }
              td { border: 1px solid #000; padding: 5px; vertical-align: middle; }
              h3 { font-size: 13.5pt; font-weight: bold; text-align: center; margin-bottom: 6px; text-transform: uppercase; }
              p.note { font-size: 11pt; font-style: italic; font-weight: bold; margin-top: 6px; margin-bottom: 16px; }
              .bg-yellow { background-color: #fef08a; }
              .bg-sky { background-color: #e0f2fe; }
              .bg-gray { background-color: #f1f5f9; }
          </style>
      </head>
      <body>
          <h3>MA TRẬN PHÂN BỐ TỶ LỆ LỆNH HỎI THEO NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY</h3>
          <table>
              <thead>
                  <tr>
                      <th rowspan="3" style="width: 120px;">Năng lực</th>
                      <th colspan="6">CÁC CẤP ĐỘ TƯ DUY</th>
                  </tr>
                  <tr>
                      <th colspan="3">Dạng 1</th>
                      <th colspan="3">Dạng 2</th>
                  </tr>
                  <tr>
                      <th style="width: 75px;">Nhận biết</th>
                      <th style="width: 75px;">Thông hiểu</th>
                      <th style="width: 75px;">Vận dụng</th>
                      <th style="width: 75px;">Nhận biết</th>
                      <th style="width: 75px;">Thông hiểu</th>
                      <th style="width: 75px;">Vận dụng</th>
                  </tr>
              </thead>
              <tbody>
                  <tr>
                      <td style="font-weight: bold; text-align: left; padding-left: 10px;">Nla</td>
                      <td style="text-align: center;">${t1.nla.d1.know}</td>
                      <td style="text-align: center;">${t1.nla.d1.understand}</td>
                      <td style="text-align: center;">${t1.nla.d1.apply}</td>
                      <td style="text-align: center;">${t1.nla.d2.know}</td>
                      <td style="text-align: center;">${t1.nla.d2.understand}</td>
                      <td style="text-align: center;">${t1.nla.d2.apply}</td>
                  </tr>
                  <tr>
                      <td style="font-weight: bold; text-align: left; padding-left: 10px;">NLb</td>
                      <td style="text-align: center;">${t1.nlb.d1.know}</td>
                      <td style="text-align: center;">${t1.nlb.d1.understand}</td>
                      <td style="text-align: center;">${t1.nlb.d1.apply}</td>
                      <td style="text-align: center;"></td>
                      <td style="text-align: center;"></td>
                      <td style="text-align: center;"></td>
                  </tr>
                  <tr>
                      <td style="font-weight: bold; text-align: left; padding-left: 10px;">NLc</td>
                      <td style="text-align: center;">${t1.nlc.d1.know}</td>
                      <td style="text-align: center;">${t1.nlc.d1.understand}</td>
                      <td style="text-align: center;">${t1.nlc.d1.apply}</td>
                      <td style="text-align: center;">${t1.nlc.d2Chung.know}<br/>${t1.nlc.d2Rieng.know} (R)</td>
                      <td style="text-align: center;">${t1.nlc.d2Chung.understand}<br/>${t1.nlc.d2Rieng.understand} (R)</td>
                      <td style="text-align: center;">${t1.nlc.d2Chung.apply}<br/>${t1.nlc.d2Rieng.apply} (R)</td>
                  </tr>
                  <tr style="font-weight: bold; background-color: #f8fafc;">
                      <td style="text-align: left; padding-left: 10px;">Tổng</td>
                      <td style="text-align: center;">${t1.totals.d1.know}</td>
                      <td style="text-align: center;">${t1.totals.d1.understand}</td>
                      <td style="text-align: center;">${t1.totals.d1.apply}</td>
                      <td style="text-align: center;">${t1.totals.d2.know}</td>
                      <td style="text-align: center;">${t1.totals.d2.understand}</td>
                      <td style="text-align: center;">${t1.totals.d2.apply}</td>
                  </tr>
                  <tr style="font-weight: bold; background-color: #f8fafc;">
                      <td rowspan="2" style="text-align: left; padding-left: 10px;">Tỉ lệ</td>
                      <td style="text-align: center;">${t1.percentages.d1.know}</td>
                      <td style="text-align: center;">${t1.percentages.d1.understand}</td>
                      <td style="text-align: center;">${t1.percentages.d1.apply}</td>
                      <td style="text-align: center;">${t1.percentages.d2.know}</td>
                      <td style="text-align: center;">${t1.percentages.d2.understand}</td>
                      <td style="text-align: center;">${t1.percentages.d2.apply}</td>
                  </tr>
                  <tr style="font-weight: bold; background-color: #f8fafc;">
                      <td colspan="3" style="text-align: center;">60%</td>
                      <td colspan="3" style="text-align: center;">40%</td>
                  </tr>
              </tbody>
          </table>
          <p class="note">Nhận biết: 40%; Thông hiểu: 30%; Vận dụng: 30%</p>

          <br/>
          <h3>MA TRẬN NỘI DUNG, NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY (kèm chỉ báo)</h3>
          <table>
              <thead>
                  <tr>
                      <th rowspan="3" style="width: 80px;">Dạng thức</th>
                      <th rowspan="3" style="width: 170px;">Chủ đề</th>
                      <th colspan="9">Năng lực tin học</th>
                      <th colspan="3" rowspan="2" style="width: 80px;">Tổng số</th>
                  </tr>
                  <tr>
                      <th colspan="3">Sử dụng và quản lý các phương tiện CNTT & TT (NLa)</th>
                      <th colspan="3">Ứng xử phù hợp trong môi trường số (NLb)</th>
                      <th colspan="3">Giải quyết vấn đề với sự hỗ trợ của máy tính (NLc)</th>
                  </tr>
                  <tr>
                      <th style="width: 32px;">B</th><th style="width: 32px;">H</th><th style="width: 32px;">V</th>
                      <th style="width: 32px;">B</th><th style="width: 32px;">H</th><th style="width: 32px;">V</th>
                      <th style="width: 38px;">B</th><th style="width: 38px;">H</th><th style="width: 44px;">V</th>
                      <th style="width: 26px;">B</th><th style="width: 26px;">H</th><th style="width: 26px;">V</th>
                  </tr>
              </thead>
              <tbody>
                  ${t2.d1Rows.map((r, i) => `
                      <tr>
                          ${i === 0 ? `<td rowspan="${t2.d1Rows.length}" style="text-align: center; font-weight: bold; background-color: #f1f5f9;">Dạng thức 1</td>` : ''}
                          <td style="font-weight: 500;">${r.topicName.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nla.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nla.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nla.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlb.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlb.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlb.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlc.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlc.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlc.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-weight: bold;">${(r.nla.knowCount + r.nlb.knowCount + r.nlc.knowCount) || ''}</td>
                          <td style="text-align: center; font-weight: bold;">${(r.nla.understandCount + r.nlb.understandCount + r.nlc.understandCount) || ''}</td>
                          <td style="text-align: center; font-weight: bold;">${(r.nla.applyCount + r.nlb.applyCount + r.nlc.applyCount) || ''}</td>
                      </tr>
                  `).join('')}

                  ${t2.d2ChungRows.map((r, i) => `
                      <tr>
                          ${i === 0 ? `<td rowspan="${t2.d2ChungRows.length}" style="text-align: center; font-weight: bold; background-color: #f1f5f9;">D2 Chung</td>` : ''}
                          <td style="font-weight: 500;">${r.topicName.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nla.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nla.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nla.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlb.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlb.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlb.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlc.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlc.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt;">${r.nlc.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-weight: bold;">${(r.nla.knowCount + r.nlb.knowCount + r.nlc.knowCount) || ''}</td>
                          <td style="text-align: center; font-weight: bold;">${(r.nla.understandCount + r.nlb.understandCount + r.nlc.understandCount) || ''}</td>
                          <td style="text-align: center; font-weight: bold;">${(r.nla.applyCount + r.nlb.applyCount + r.nlc.applyCount) || ''}</td>
                      </tr>
                  `).join('')}

                  ${t2.d2CSRow ? `
                      <tr class="bg-yellow">
                          <td style="text-align: center; font-weight: bold;">D2 (CS)</td>
                          <td style="font-weight: 500;">${t2.d2CSRow.topicName.replace(/\n/g, '<br/>')}</td>
                          <td></td><td></td><td></td><td></td><td></td><td></td>
                          <td style="text-align: center; font-size: 10pt; font-weight: bold;">${t2.d2CSRow.nlc.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt; font-weight: bold;">${t2.d2CSRow.nlc.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt; font-weight: bold;">${t2.d2CSRow.nlc.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-weight: bold;">${t2.d2CSRow.nlc.knowCount}</td>
                          <td style="text-align: center; font-weight: bold;">${t2.d2CSRow.nlc.understandCount}</td>
                          <td style="text-align: center; font-weight: bold;">${t2.d2CSRow.nlc.applyCount}</td>
                      </tr>
                  ` : ''}

                  ${t2.d2ICTRow ? `
                      <tr class="bg-sky">
                          <td style="text-align: center; font-weight: bold;">D2 (ICT)</td>
                          <td style="font-weight: 500;">${t2.d2ICTRow.topicName.replace(/\n/g, '<br/>')}</td>
                          <td></td><td></td><td></td><td></td><td></td><td></td>
                          <td style="text-align: center; font-size: 10pt; font-weight: bold;">${t2.d2ICTRow.nlc.know.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt; font-weight: bold;">${t2.d2ICTRow.nlc.understand.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-size: 10pt; font-weight: bold;">${t2.d2ICTRow.nlc.apply.replace(/\n/g, '<br/>')}</td>
                          <td style="text-align: center; font-weight: bold;">${t2.d2ICTRow.nlc.knowCount}</td>
                          <td style="text-align: center; font-weight: bold;">${t2.d2ICTRow.nlc.understandCount}</td>
                          <td style="text-align: center; font-weight: bold;">${t2.d2ICTRow.nlc.applyCount}</td>
                      </tr>
                  ` : ''}

                  <tr style="font-weight: bold; background-color: #e2e8f0;">
                      <td colspan="2" style="text-align: left; padding-left: 10px;">Số lượng:</td>
                      <td style="text-align: center;">${t2.summary.nla.know}</td>
                      <td style="text-align: center;">${t2.summary.nla.understand}</td>
                      <td style="text-align: center;">${t2.summary.nla.apply}</td>
                      <td style="text-align: center;">${t2.summary.nlb.know}</td>
                      <td style="text-align: center;">${t2.summary.nlb.understand}</td>
                      <td style="text-align: center;">${t2.summary.nlb.apply}</td>
                      <td style="text-align: center;">${t2.summary.nlc.know}</td>
                      <td style="text-align: center;">${t2.summary.nlc.understand}</td>
                      <td style="text-align: center;">${t2.summary.nlc.apply}</td>
                      <td style="text-align: center;">${t2.summary.total.know}</td>
                      <td style="text-align: center;">${t2.summary.total.understand}</td>
                      <td style="text-align: center;">${t2.summary.total.apply}</td>
                  </tr>
                  <tr style="font-weight: bold; background-color: #e2e8f0;">
                      <td colspan="2" style="text-align: left; padding-left: 10px;">Phần trăm:</td>
                      <td colspan="3" style="text-align: center;">${t2.summary.percentNLa}</td>
                      <td colspan="3" style="text-align: center;">${t2.summary.percentNLb}</td>
                      <td colspan="3" style="text-align: center;">${t2.summary.percentNLc}</td>
                      <td style="text-align: center;">${t2.summary.percentTotal.know}</td>
                      <td style="text-align: center;">${t2.summary.percentTotal.understand}</td>
                      <td style="text-align: center;">${t2.summary.percentTotal.apply}</td>
                  </tr>
              </tbody>
          </table>
      </body>
      </html>`;

      const blob = await asBlob(htmlString, { orientation: 'landscape', margins: { top: 720, right: 720, bottom: 720, left: 720 } });
      const filenameGrade = Array.isArray(selectedGrade) ? selectedGrade.join('_') : (selectedGrade || '10_11');
      saveAs(blob as Blob, `Ma_Tran_TinHoc_${filenameGrade}_ChuanMauPDF.docx`);
    } catch (error) {
      console.error("Lỗi xuất ma trận Word:", error);
      setGenerationError("Lỗi xuất ma trận Word.");
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  const formatMatrixForPrompt = (data: Topic[], grade: string, config: ScoreConfig): string => {
    let promptString = `MA TRẬN VÀ YÊU CẦU ĐỀ KIỂM TRA MÔN TIN HỌC LỚP ${grade} - SÁCH CÁNH DIỀU\n\n`;
    promptString += `PHÂN BỐ ĐIỂM:\n- Trắc nghiệm nhiều lựa chọn: ${config.mc} điểm\n- Trắc nghiệm Đúng-Sai: ${config.tf} điểm\n- Trắc nghiệm Trả lời ngắn: ${config.sa} điểm\n- Tự luận: ${config.essay} điểm\n\n`;
    promptString += `CHI TIẾT MA TRẬN:\n`;
    data.forEach(topic => {
      const topicHasQuestions = topic.units.some(unit => Object.values(unit.levels).some(level => Object.values(level).some(cell => cell.questions > 0)));
      if (!topicHasQuestions) return;
      promptString += `\n# CHỦ ĐỀ: ${topic.topicName}\n`;
      topic.units.forEach(unit => {
        const unitHasQuestions = Object.values(unit.levels).some(level => Object.values(level).some(cell => cell.questions > 0));
        if (!unitHasQuestions) return;
        promptString += `## Bài học: ${unit.name}\n### Yêu cầu cần đạt:\n- Biết: ${unit.requirements?.know || 'Không có'}\n- Hiểu: ${unit.requirements?.understand || 'Không có'}\n- Vận dụng: ${unit.requirements?.apply || 'Không có'}\n### Số lượng câu hỏi:\n`;
        const qTypes: { key: keyof typeof unit.levels; name: string }[] = [{ key: 'mc', name: 'Nhiều lựa chọn' }, { key: 'tf', name: 'Đúng-Sai' }, { key: 'sa', name: 'Trả lời ngắn' }, { key: 'essay', name: 'Tự luận' }];
        const cLevels: { key: keyof typeof unit.levels.mc; name: string }[] = [{ key: 'know', name: 'Biết' }, { key: 'understand', name: 'Hiểu' }, { key: 'apply', name: 'Vận dụng' }];
        qTypes.forEach(qType => { cLevels.forEach(cLevel => { const cell = unit.levels[qType.key][cLevel.key]; if (cell.questions > 0) promptString += `- ${qType.name} - ${cLevel.name}: ${cell.questions} câu\n`; }); });
      });
    });
    return promptString;
  };

  const handleGenerateTest = async () => {
    if (!matrixData || !selectedGrade || !scoreConfig || !matrixTotals) return;
    if (!userApiKey) {
      setGenerationError('Bạn phải nhập Gemini API Key cá nhân của riêng mình trước khi tạo đề.');
      setIsGeminiKeyModalOpen(true);
      return;
    }
    setIsGeneratingTest(true);
    setGenerationError(null);
    try {
      const matrixPromptData = formatMatrixForPrompt(matrixData, selectedGrade, scoreConfig);
      
      const totalMc = (matrixTotals.totalQuestions.mc.know as number) + (matrixTotals.totalQuestions.mc.understand as number) + (matrixTotals.totalQuestions.mc.apply as number);
      const totalTf = (matrixTotals.totalQuestions.tf.know as number) + (matrixTotals.totalQuestions.tf.understand as number) + (matrixTotals.totalQuestions.tf.apply as number);
      const totalSa = (matrixTotals.totalQuestions.sa.know as number) + (matrixTotals.totalQuestions.sa.understand as number) + (matrixTotals.totalQuestions.sa.apply as number);
      const totalEssay = (matrixTotals.totalQuestions.essay.know as number) + (matrixTotals.totalQuestions.essay.understand as number) + (matrixTotals.totalQuestions.essay.apply as number);

      // Tính số câu hỏi Đúng/Sai (mỗi câu lớn có 4 ý a,b,c,d)
      const numTfQuestions = totalTf > 0 ? (totalTf <= 4 ? 1 : totalTf <= 8 ? 2 : totalTf <= 12 ? 3 : Math.round(totalTf / 4)) : 0;

      const totalMcScore = ((matrixTotals.totalScores.mc.know as number) + (matrixTotals.totalScores.mc.understand as number) + (matrixTotals.totalScores.mc.apply as number)).toFixed(1);
      const totalTfScore = ((matrixTotals.totalScores.tf.know as number) + (matrixTotals.totalScores.tf.understand as number) + (matrixTotals.totalScores.tf.apply as number)).toFixed(1);
      const totalSaScore = ((matrixTotals.totalScores.sa.know as number) + (matrixTotals.totalScores.sa.understand as number) + (matrixTotals.totalScores.sa.apply as number)).toFixed(1);
      const totalMcScoreVi = totalMcScore.replace('.', ',');
      const totalTfScoreVi = totalTfScore.replace('.', ',');
      const totalSaScoreVi = totalSaScore.replace('.', ',');

      const isBilingualMode = examLanguage === 'bilingual';
      const isEnglishMode = examLanguage === 'en';
      let partTitles = '';
      let partIndex = 1;
      let tfPartRoman = '';
      let saPartRoman = '';
      let essayPartRoman = '';

      if (isEnglishMode) {
        if (totalMc > 0) {
          partTitles += `  - Part ${toRoman(partIndex)} Title: <h4 style="font-weight: bold; margin-top: 15px;">PART ${toRoman(partIndex)}. Multiple Choice Questions (${totalMcScore} points - ${totalMc} questions). Answer from Question 1 to Question ${totalMc}. For each question, choose only ONE correct option.</h4>\n`;
          partIndex++;
        }
        if (totalTf > 0) {
          tfPartRoman = toRoman(partIndex);
          partTitles += `  - Part ${tfPartRoman} Title: <h4 style="font-weight: bold; margin-top: 15px;">PART ${tfPartRoman}. True/False Questions (${totalTfScore} points - ${numTfQuestions} questions, each with 4 statements a, b, c, d; 0.25 points per correct statement). Answer from Question 1 to Question ${numTfQuestions}.</h4>\n`;
          partIndex++;
        }
        if (totalSa > 0) {
          saPartRoman = toRoman(partIndex);
          partTitles += `  - Part ${saPartRoman} Title: <h4 style="font-weight: bold; margin-top: 15px;">PART ${saPartRoman}. Short Answer Questions (${totalSaScore} points - ${totalSa} questions). Answer from Question 1 to Question ${totalSa}. Each answer must be a numeric value of strictly 4 characters (including "-" or "," if applicable).</h4>\n`;
          partIndex++;
        }
        if (totalEssay > 0) {
          essayPartRoman = toRoman(partIndex);
          partTitles += `  - Part ${essayPartRoman} Title: <h4 style="font-weight: bold; margin-top: 15px;">PART ${essayPartRoman}. Constructed-Response Questions. Present complete solutions for the following questions.</h4>\n`;
        }
      } else {
        if (totalMc > 0) {
          partTitles += `  - Tiêu đề Phần ${toRoman(partIndex)}: <h4 style="font-weight: bold; margin-top: 15px;">PHẦN ${toRoman(partIndex)}. Câu hỏi trắc nghiệm nhiều lựa chọn (${totalMcScoreVi} điểm - ${totalMc} câu). Thí sinh trả lời từ câu 1 đến câu ${totalMc}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.</h4>\n`;
          partIndex++;
        }
        if (totalTf > 0) {
          tfPartRoman = toRoman(partIndex);
          partTitles += `  - Tiêu đề Phần ${tfPartRoman}: <h4 style="font-weight: bold; margin-top: 15px;">PHẦN ${tfPartRoman}. Câu hỏi trắc nghiệm dạng Đúng/Sai (${totalTfScoreVi} điểm - ${numTfQuestions} câu, mỗi câu có 4 ý a, b, c, d, mỗi ý đúng được 0,25 đ). Thí sinh trả lời từ câu 1 đến câu ${numTfQuestions}.</h4>\n`;
          partIndex++;
        }
        if (totalSa > 0) {
          saPartRoman = toRoman(partIndex);
          partTitles += `  - Tiêu đề Phần ${saPartRoman}: <h4 style="font-weight: bold; margin-top: 15px;">PHẦN ${saPartRoman}. Câu hỏi trắc nghiệm dạng trả lời ngắn (${totalSaScoreVi} điểm – ${totalSa} câu). Thí sinh trả lời từ câu 1 đến câu ${totalSa} (đáp án gồm đúng 4 kí tự số; nếu có dấu "-" hoặc dấu "," thì giảm số chữ số tương ứng).</h4>\n`;
          partIndex++;
        }
        if (totalEssay > 0) {
          essayPartRoman = toRoman(partIndex);
          partTitles += `  - Tiêu đề Phần ${essayPartRoman}: <h4 style="font-weight: bold; margin-top: 15px;">PHẦN ${essayPartRoman}. Câu hỏi tự luận. Thí sinh trình bày lời giải cho các câu hỏi sau.</h4>\n`;
        }
      }

      // 14 tổ hợp Đúng/Sai hợp lệ cho 4 ý a, b, c, d (loại bỏ trường hợp 4Đ hoặc 4S)
      const generateDynamicTfPlan = (versionIdx: number, count: number) => {
        if (count <= 0) return { planText: '', jsonExample: '[]', assignedPatterns: [] as string[] };
        
        const p1 = ['ĐSSS', 'SĐSS', 'SSĐS', 'SSSĐ'];
        const p2 = ['ĐĐSS', 'ĐSĐS', 'ĐSSĐ', 'SĐĐS', 'SĐSĐ', 'SSĐĐ'];
        const p3 = ['ĐĐĐS', 'ĐĐSĐ', 'ĐSĐĐ', 'SĐĐĐ'];

        const shuffle = (arr: string[]) => {
          const a = [...arr];
          for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
          }
          return a;
        };

        const s1 = shuffle(p1);
        const s2 = shuffle(p2);
        const s3 = shuffle(p3);

        const sequences = [
          [s2[0], s1[0], s3[0], s2[1], s3[1], s2[2]],
          [s3[0], s2[1], s1[0], s2[2], s1[1], s3[1]],
          [s1[1], s3[1], s2[3], s2[0], s3[2], s1[2]],
          [s2[2], s1[2], s2[4], s3[2], s2[5], s1[0]],
          [s3[2], s2[5], s1[3], s2[3], s1[0], s3[0]]
        ];

        const baseSeq = sequences[versionIdx % sequences.length];
        const assigned: string[] = [];
        for (let q = 0; q < count; q++) {
          let candidate = baseSeq[q % baseSeq.length];
          if (assigned.length > 0 && candidate === assigned[assigned.length - 1]) {
            candidate = p2.find(p => p !== assigned[assigned.length - 1]) || 'ĐSĐS';
          }
          assigned.push(candidate);
        }

        const formattedAssigned = isEnglishMode
          ? assigned.map(pat => pat.replace(/Đ/g, 'T').replace(/S/g, 'F'))
          : assigned;

        const planLines = formattedAssigned.map((pat, idx) => {
          if (isEnglishMode) {
            const aDesc = pat[0] === 'T' ? 'TRUE (underline <u>a)</u>)' : 'FALSE (plain a), NO underline)';
            const bDesc = pat[1] === 'T' ? 'TRUE (underline <u>b)</u>)' : 'FALSE (plain b), NO underline)';
            const cDesc = pat[2] === 'T' ? 'TRUE (underline <u>c)</u>)' : 'FALSE (plain c), NO underline)';
            const dDesc = pat[3] === 'T' ? 'TRUE (underline <u>d)</u>)' : 'FALSE (plain d), NO underline)';
            return `  - Question ${idx + 1}: Pattern [${pat}] -> [a: ${aDesc} | b: ${bDesc} | c: ${cDesc} | d: ${dDesc}]`;
          }
          const aDesc = pat[0] === 'Đ' ? 'ĐÚNG (gạch chân <u>a)</u>)' : 'SAI (ghi a) KHÔNG gạch chân)';
          const bDesc = pat[1] === 'Đ' ? 'ĐÚNG (gạch chân <u>b)</u>)' : 'SAI (ghi b) KHÔNG gạch chân)';
          const cDesc = pat[2] === 'Đ' ? 'ĐÚNG (gạch chân <u>c)</u>)' : 'SAI (ghi c) KHÔNG gạch chân)';
          const dDesc = pat[3] === 'Đ' ? 'ĐÚNG (gạch chân <u>d)</u>)' : 'SAI (ghi d) KHÔNG gạch chân)';
          return `  - Câu ${idx + 1}: Mẫu [${pat}] -> [ý a: ${aDesc} | ý b: ${bDesc} | ý c: ${cDesc} | ý d: ${dDesc}]`;
        }).join('\n');

        const jsonArr = formattedAssigned.map((pat, idx) => `{"q": ${idx + 1}, "ans": "${pat}"}`).join(',\n    ');

        return { 
          planText: planLines, 
          jsonExample: `[\n    ${jsonArr}\n  ]`, 
          assignedPatterns: formattedAssigned 
        };
      };

      const getPromptForVersion = (versionIndex: number, tfPlan: ReturnType<typeof generateDynamicTfPlan>) => {
        let difficultyInstruction = '';
        if (selectedDifficulty === 'Cơ bản') {
            difficultyInstruction = `- ĐỘ KHÓ: Cơ bản. Đề thi hướng tới học sinh đại trà. Các câu hỏi nhận biết và thông hiểu cần rõ ràng, dễ hiểu. Vận dụng ở mức độ cơ bản.`;
        } else if (selectedDifficulty === 'Nâng cao') {
            difficultyInstruction = `- ĐỘ KHÓ: Nâng cao. Đề thi hướng tới học sinh khá giỏi. Tăng cường các câu hỏi yêu cầu suy luận, phân tích, và vận dụng vào các tình huống thực tiễn phức tạp hơn.`;
        } else if (selectedDifficulty === 'HSG') {
            difficultyInstruction = `- ĐỘ KHÓ: Học sinh giỏi (HSG). Đề thi có độ phân hóa cao, đòi hỏi tư duy thuật toán sâu sắc, khả năng tối ưu hóa và giải quyết các bài toán hóc búa, các tình huống thực tế mang tính thách thức cao.`;
        }

        let detailExplanationPatternMC = '';
        let detailExplanationPatternTF = '';
        if (selectedDifficulty === 'Nâng cao' || selectedDifficulty === 'HSG') {
            detailExplanationPatternMC = isEnglishMode
              ? `<br><b><i>Detailed Explanation:</i></b> <i>Step-by-step explanation (required for Advanced/Gifted levels)...</i>`
              : `<br><b><i>Giải thích chi tiết:</i></b> <i>Nội dung giải thích chi tiết (chỉ bắt buộc đối với mức độ Nâng cao và HSG)...</i>`;
            detailExplanationPatternTF = isEnglishMode
              ? `<br>&nbsp;&nbsp;&nbsp;&nbsp;<b><i>Detailed Explanation:</i></b> <i>Step-by-step explanation (required for Advanced/Gifted levels)...</i>`
              : `<br>&nbsp;&nbsp;&nbsp;&nbsp;<b><i>Giải thích chi tiết:</i></b> <i>Nội dung giải thích chi tiết (chỉ bắt buộc đối với mức độ Nâng cao và HSG)...</i>`;
        }

        let chuDe1Instruction = '';
        if (matrixPromptData.includes('Máy tính và xã hội tri thức')) {
            chuDe1Instruction = `
**ĐẶC BIỆT LƯU Ý VỚI CHỦ ĐỀ "Máy tính và xã hội tri thức":**
Bạn PHẢI ưu tiên tạo thật nhiều các bài tập tính toán định lượng (trắc nghiệm và tự luận) dựa theo các dạng bài tập mẫu sau đây:
- ĐỐI VỚI MỨC CƠ BẢN:
  + Dạng 1: Đổi đơn vị lưu trữ (VD: Đổi $2048\\text{ KB}$ sang $\\text{MB}$. Nhớ: đơn vị nhỏ -> lớn thì chia $1024$, lớn -> nhỏ thì nhân $1024$).
  + Dạng 2: Đổi đơn vị nhiều bước (VD: Đổi $3\\text{ GB}$ sang $\\text{KB}$).
  + Dạng 3: Tính số file lưu được trên thiết bị (VD: Thẻ nhớ $2\\text{ GB}$ lưu được tối đa bao nhiêu ảnh $2\\text{ MB}$).
  + Dạng 4: Tính thời gian truyền dữ liệu đơn giản (VD: Tải file $80\\text{ MB}$ với tốc độ $10\\text{ Mbps}$. Lưu ý đổi $\\text{MB}$ sang $\\text{Mbit}$ bằng cách nhân $8$, thời gian $t = \\frac{\\text{Dung lượng (Mbit)}}{\\text{Tốc độ (Mbps)}}$).
- ĐỐI VỚI MỨC NÂNG CAO:
  + Dạng 1: Tính dung lượng ảnh số ($$\\text{Dung lượng} = \\text{Rộng} \\times \\text{Cao} \\times \\text{Số bit màu}$$).
  + Dạng 2: Tính dung lượng file âm thanh ($$\\text{Dung lượng} = \\text{Thời gian (s)} \\times \\text{Tần số lấy mẫu} \\times \\text{Độ sâu bit} \\times \\text{Số kênh}$$).
  + Dạng 3: Tốc độ truyền (Tính ngược tốc độ cần thiết $\\text{Mbps}$ để tải file dung lượng $X$ trong thời gian $Y$).
  + Dạng 4: Bài toán lưu trữ tổng hợp nhiều loại file và tính lượng dự phòng.
- ĐỐI VỚI MỨC HỌC SINH GIỎI (HSG):
  + Dạng 1: Tính dung lượng video (kết hợp dung lượng hình và âm chưa nén).
  + Dạng 2: Bài toán nén dữ liệu (Tính tỉ lệ nén ví dụ tỉ lệ $3.75:1$, hoặc phần trăm tiết kiệm dung lượng).
  + Dạng 3: Bài toán chi phí lưu trữ (So sánh mua ổ cứng vật lý và thuê máy chủ đám mây tính thời gian theo năm).
  + Dạng 4: Bài toán tổng hợp lập kế hoạch hệ thống số (Kết hợp ảnh, video, tài liệu cho nhiều đối tượng, tính dự phòng bằng $\\%$).
Hãy sinh số liệu ngẫu nhiên đa dạng cho mỗi đề để không bị trùng lặp kết quả.`;
        }

        const isGrade12 = selectedGrade === '12' || (Array.isArray(selectedGrade) && selectedGrade.includes('12'));
        const hasTopic4Tin12 = matrixPromptData.includes('HTML') ||
                               matrixPromptData.includes('trang web') ||
                               matrixPromptData.includes('Tạo danh sách, bảng') ||
                               matrixPromptData.includes('Tạo biểu mẫu') ||
                               matrixPromptData.includes('CSS') ||
                               matrixPromptData.includes('Bài 7') ||
                               matrixPromptData.includes('Bài 8') ||
                               matrixPromptData.includes('Bài 9') ||
                               matrixPromptData.includes('Bài 10') ||
                               matrixPromptData.includes('Bài 11') ||
                               matrixPromptData.includes('Bài 12') ||
                               matrixPromptData.includes('Bài 13') ||
                               matrixPromptData.includes('Bài 14') ||
                               matrixPromptData.includes('Bài 15') ||
                               matrixPromptData.includes('Bài 16') ||
                               matrixPromptData.includes('Bài 17') ||
                               matrixPromptData.includes('Bài 18') ||
                               (isGrade12 && (matrixPromptData.includes('Chủ đề 4') || matrixPromptData.includes('Giải quyết vấn đề với sự trợ giúp của máy tính')));

        let chuDe4Tin12Instruction = '';
        if (hasTopic4Tin12 || isGrade12) {
            chuDe4Tin12Instruction = `
**ĐẶC BIỆT LƯU Ý VỚI TIN HỌC 12: CHỦ ĐỀ 4 (BÀI 7 ĐẾN BÀI 18 - HTML, CSS, BẢNG, BIỂU MẪU, WEB):**
Người dùng yêu cầu ĐẶC BIỆT: Đối với TẤT CẢ các câu hỏi VẬN DỤNG và VẬN DỤNG CAO (ở cả Phần I Trắc nghiệm 4 lựa chọn, Phần II Đúng/Sai và Phần Tự luận) thuộc Chủ đề 4 Tin học 12 (đặc biệt là Bài 7 đến Bài 18: HTML, tạo bảng \`<table>\`, thuộc tính \`colspan\`, \`rowspan\`, tạo liên kết, chèn hình ảnh, biểu mẫu \`<form>\`, và định dạng CSS):

1. **CẤU TRÚC ĐOẠN CODE HTML PHẢI CHUẨN MỰC, THỤT LỀ TỪNG CẤP BẬC RÕ RÀNG NHƯ HÌNH MẪU SAU:**
   Mọi đoạn code HTML (đặc biệt là code tạo bảng \`<table>\`, các hàng \`<tr>\`, ô dữ liệu \`<td>\`, tiêu đề \`<th>\`, các thuộc tính gộp ô \`colspan\`, \`rowspan\`, đường viền \`border\`, hoặc thẻ danh sách, biểu mẫu, CSS) PHẢI được thụt lề cấp bậc rõ ràng từng dòng (thẻ cha ở ngoài, thẻ con thụt lề 2 dấu cách, thẻ đóng cùng hàng với thẻ mở tương ứng). Tuyệt đối không viết dồn hết code trên một dòng.
   
   **HÌNH MẪU CẤU TRÚC CODE HTML BẮT BUỘC:**
\`\`\`html
<table border="1">
  <tr>
    <td>Cell 1</td>
    <td>Cell 2</td>
  </tr>
  <tr>
    <td colspan="2">Cell 3</td>
  </tr>
</table>
\`\`\`

2. **CÁCH TRÌNH BÀY ĐOẠN CODE TRONG ĐỀ THI (HTML):**
   - Đặt đoạn code trong thẻ <pre style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 14px; font-family: 'Consolas', 'Courier New', monospace; font-size: 11pt; border-radius: 6px; margin: 8px 0; line-height: 1.5; white-space: pre; text-align: left; display: block;"><code>...</code></pre>
   - BẮT BUỘC mã hóa dấu nhỏ hơn và lớn hơn của các thẻ HTML thành &lt; và &gt; (ví dụ: &lt;table border="1"&gt;, &lt;tr&gt;, &lt;td&gt;Cell 1&lt;/td&gt;, &lt;td colspan="2"&gt;Cell 3&lt;/td&gt;) để trình duyệt không tự parse đoạn code thành một bảng thực tế, mà hiển thị chính xác từng dòng mã nguồn để học sinh quan sát, phân tích và trả lời câu hỏi.

3. **CÁC DẠNG BÀI TẬP VẬN DỤNG TRỌNG TÂM CHO BÀI 7 ĐẾN BÀI 18:**
   - **Dạng 1 (Đọc hiểu và dự đoán cấu trúc bảng từ mã nguồn HTML):**
     Cho một đoạn mã HTML có cấu trúc chuẩn như hình mẫu trên (sử dụng các thẻ \`<table>\`, \`<tr>\`, \`<td>\`, \`<th>\`, thuộc tính \`border\`, \`colspan\`, \`rowspan\`).
     Hỏi: Sau khi hiển thị trên trình duyệt, bảng gồm bao nhiêu hàng, bao nhiêu cột? Ô dữ liệu nào trải dài qua nhiều cột (colspan) hoặc nhiều hàng (rowspan)? Hoặc bảng hiển thị tương ứng với mô tả/sơ đồ nào?
   - **Dạng 2 (Viết/Chọn đoạn mã HTML tạo bảng theo yêu cầu):**
     Cho một mô tả bảng biểu thực tế (hoặc bảng mô phỏng: Dòng 1 gồm 2 ô "Cell 1" và "Cell 2"; Dòng 2 gồm 1 ô "Cell 3" gộp ngang 2 cột). Yêu cầu thí sinh chọn đoạn mã HTML chính xác để tạo bảng đó (ở cả 4 phương án A, B, C, D đều trình bày đoạn mã HTML thụt dòng đẹp mắt theo đúng cấu trúc hình mẫu).
   - **Dạng 3 (Câu hỏi Đúng/Sai - D2 phân hóa theo ngữ cảnh lập trình web):**
     Đoạn văn dẫn ngữ cảnh đưa ra đoạn mã HTML hoàn chỉnh tạo bảng thông tin, thời khóa biểu, bảng điểm học sinh hoặc biểu mẫu liên hệ có cấu trúc chuẩn như hình mẫu.
     Bốn ý a), b), c), d) kiểm tra toàn diện:
     + Ý a (Biết): Nhận biết chức năng của thẻ (ví dụ thẻ <table> để tạo bảng, <tr> tạo hàng, <td> tạo ô dữ liệu, border="1" tạo viền).
     + Ý b (Hiểu): Phân tích số hàng và số cột hiển thị của bảng trong mã nguồn.
     + Ý c (Vận dụng): Phân tích việc sử dụng thuộc tính \`colspan\` và \`rowspan\` (ví dụ: giải thích tại sao ô Cell 3 dùng \`colspan="2"\`, nếu đổi sang \`rowspan="2"\` thì bảng sẽ bị lỗi hiển thị hoặc thay đổi cấu trúc như thế nào).
     + Ý d (Vận dụng cao): Đề xuất đoạn mã bổ sung để thêm hàng mới có 2 ô dữ liệu hoặc định dạng CSS cho bảng (như border-collapse: collapse; text-align: center;).
   - **Dạng 4 (Biểu mẫu Form & Đa phương tiện - Bài 10, 11, 12):**
     Các đoạn mã HTML tạo biểu mẫu (<form action="..." method="...">, <input type="text">, <input type="radio">, <select>, <button>), chèn ảnh (<img src="..." alt="...">), liên kết (<a href="...">) cũng phải thụt lề chuẩn mực từng thẻ con.
   - **Dạng 5 (CSS định dạng bảng và bố cục - Bài 13 đến 18):**
     Các quy tắc CSS định dạng bảng (border, border-collapse, padding, background-color, color, text-align) hoặc bộ chọn ưu tiên (tag, class, id) được viết thành khối code rõ ràng, phân cấp.`;
        }

        const isGrade10 = selectedGrade === '10' || (Array.isArray(selectedGrade) && selectedGrade.includes('10'));
        const isAdvancedOrGifted = selectedDifficulty === 'Nâng cao' || selectedDifficulty === 'HSG';
        const hasTopic5Tin10 = matrixPromptData.includes('Python') ||
                               matrixPromptData.includes('python') ||
                               matrixPromptData.includes('Biến và lệnh gán') ||
                               matrixPromptData.includes('Câu lệnh điều kiện If') ||
                               matrixPromptData.includes('Câu lệnh lặp For') ||
                               matrixPromptData.includes('Câu lệnh lặp while') ||
                               matrixPromptData.includes('Kiểu dữ liệu danh sách') ||
                               matrixPromptData.includes('Xâu kí tự') ||
                               matrixPromptData.includes('Hàm trong Python') ||
                               matrixPromptData.includes('Tham số của hàm') ||
                               matrixPromptData.includes('Phạm vi của biến') ||
                               matrixPromptData.includes('Nhận biết lỗi chương trình') ||
                               matrixPromptData.includes('Kiểm thử và gỡ lỗi') ||
                               matrixPromptData.includes('Bài 16') ||
                               matrixPromptData.includes('Bài 17') ||
                               matrixPromptData.includes('Bài 18') ||
                               matrixPromptData.includes('Bài 19') ||
                               matrixPromptData.includes('Bài 20') ||
                               matrixPromptData.includes('Bài 21') ||
                               matrixPromptData.includes('Bài 22') ||
                               matrixPromptData.includes('Bài 23') ||
                               matrixPromptData.includes('Bài 24') ||
                               matrixPromptData.includes('Bài 25') ||
                               matrixPromptData.includes('Bài 26') ||
                               matrixPromptData.includes('Bài 27') ||
                               matrixPromptData.includes('Bài 28') ||
                               matrixPromptData.includes('Bài 29') ||
                               matrixPromptData.includes('Bài 30') ||
                               matrixPromptData.includes('Bài 31') ||
                               matrixPromptData.includes('Bài 32') ||
                               (isGrade10 && (matrixPromptData.includes('Chủ đề 5') || matrixPromptData.includes('Giải quyết vấn đề với sự trợ giúp của máy tính')));

        let chuDe5Tin10Instruction = '';
        if (isAdvancedOrGifted && (hasTopic5Tin10 || isGrade10)) {
            chuDe5Tin10Instruction = `
**ĐẶC BIỆT BẮT BUỘC KHI Ở CHẾ ĐỘ "${selectedDifficulty.toUpperCase()}" VỚI TIN HỌC 10 - CHỦ ĐỀ 5 (BÀI 16 ĐẾN BÀI 31: GIẢI QUYẾT VẤN ĐỀ VỚI SỰ TRỢ GIÚP CỦA MÁY TÍNH - LẬP TRÌNH):**
Người dùng yêu cầu ĐẶC BIỆT: Khi chọn chế độ **Nâng cao** hoặc **HSG (Học sinh giỏi)**, đối với TẤT CẢ các câu hỏi **VẬN DỤNG / VẬN DỤNG CAO** (ở cả Phần I Trắc nghiệm nhiều lựa chọn, Phần II Trắc nghiệm Đúng/Sai và Phần Tự luận) thuộc Tin học 10 Chủ đề 5 (từ Bài 16 đến Bài 31: biến, phép gán, câu lệnh rẽ nhánh \`if-else\`, vòng lặp \`for\`/\`while\` lồng nhau, \`break\`/\`continue\`, kiểu danh sách/mảng \`list\`, xâu kí tự \`string\`, chương trình con/hàm \`def\`, phạm vi biến, kiểm thử và gỡ lỗi):

1. **BẮT BUỘC TRÌNH BÀY ĐOẠN CODE TRONG BẢNG SO SÁNH 2 CỘT SONG SONG (CỘT TRÁI: Python | CỘT PHẢI: C++) ĐÚNG NHƯ HÌNH MẪU SAU:**
   Mọi đoạn mã chương trình trong câu hỏi vận dụng PHẢI được đặt trong một bảng HTML (\`<table>\`) có viền đơn màu đen rõ nét, chia làm 2 cột bằng nhau:
   - **Dòng tiêu đề (Hàng 1):** Cột 1 ghi **Python** (in đậm, căn giữa); Cột 2 ghi **C++** (in đậm, căn giữa).
   - **Dòng mã nguồn (Hàng 2):** Cột 1 chứa đoạn mã **Python**; Cột 2 chứa đoạn mã **C++** tương đương hoàn toàn về thuật toán, biến số và kết quả đầu ra.
   - Cả 2 đoạn mã phải được căn lề trái (\`text-align: left\`), căn lề trên (\`vertical-align: top\`), thụt lề từng cấp độ rõ ràng bằng \`&nbsp;&nbsp;&nbsp;&nbsp;\` (4 khoảng trắng không ngắt dòng cho mỗi cấp thụt lề) và ngắt dòng bằng thẻ \`<br>\`.

2. **MẪU MÃ HTML BẢNG CODE SONG SONG (Python | C++) BẮT BUỘC TUÂN THỦ:**
\`\`\`html
<table border="1" class="code-comparison-table" style="width: 100%; border-collapse: collapse; border: 1px solid #000000; margin: 10px 0; font-family: 'Times New Roman', Times, serif; font-size: 13pt;">
  <tr>
    <th style="width: 50%; border: 1px solid #000000; padding: 6px 10px; text-align: center; font-weight: bold; background-color: #ffffff;">Python</th>
    <th style="width: 50%; border: 1px solid #000000; padding: 6px 10px; text-align: center; font-weight: bold; background-color: #ffffff;">C++</th>
  </tr>
  <tr>
    <td style="width: 50%; border: 1px solid #000000; padding: 8px 12px; text-align: left; vertical-align: top; line-height: 1.4;">
      s = 0<br>
      for i in range(1, 6):<br>
      &nbsp;&nbsp;&nbsp;&nbsp;for j in range(1, 6):<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;if j &gt; i:<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;break<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;if (i + j) % 2 == 0:<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;s += 1<br>
      print(s)
    </td>
    <td style="width: 50%; border: 1px solid #000000; padding: 8px 12px; text-align: left; vertical-align: top; line-height: 1.4;">
      #include &lt;iostream&gt;<br>
      using namespace std;<br>
      <br>
      int main() {<br>
      &nbsp;&nbsp;&nbsp;&nbsp;int s = 0;<br>
      &nbsp;&nbsp;&nbsp;&nbsp;for (int i = 1; i &lt;= 5; i++) {<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;for (int j = 1; j &lt;= 5; j++) {<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;if (j &gt; i) break;<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;if ((i + j) % 2 == 0)<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;s++;<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;}<br>
      &nbsp;&nbsp;&nbsp;&nbsp;}<br>
      &nbsp;&nbsp;&nbsp;&nbsp;cout &lt;&lt; s;<br>
      &nbsp;&nbsp;&nbsp;&nbsp;return 0;<br>
      }
    </td>
  </tr>
</table>
\`\`\`

3. **CÁC QUY TẮC KỸ THUẬT BẮT BUỘC KHI VIẾT BẢNG CODE PYTHON | C++:**
   - **Mã hóa ký tự \`<\` và \`>\`:** Trong cột code (đặc biệt là cột C++), BẮT BUỘC viết \`&lt;\` thay cho \`<\` và \`&gt;\` thay cho \`>\` (ví dụ: \`#include &lt;iostream&gt;\`, \`#include &lt;string&gt;\`, \`#include &lt;vector&gt;\`, \`i &lt;= 5\`, \`j &gt; i\`, \`cout &lt;&lt; s;\`, \`cin &gt;&gt; n;\`) để trình duyệt và Word hiển thị đầy đủ \`#include <iostream>\` mà không bị mất thẻ.
   - **KHÔNG dùng Markdown code block (\`\`\`):** Đặt trực tiếp thẻ \`<table border="1" class="code-comparison-table" ...>...</table>\` vào trong nội dung câu hỏi HTML.
   - **Độ khó thuật toán xứng tầm Nâng cao / HSG (Bài 16 - Bài 31):**
     + Thiết kế các đoạn chương trình có tính phân hóa tư duy cao: vòng lặp lồng nhau có điều kiện dừng \`break\` / \`continue\`, biến đếm/tổng tích lũy có điều kiện chia hết, xử lý danh sách/mảng 1 chiều (tìm cực trị, đếm cặp phần tử, sàng lọc, biến đổi danh sách), xử lý xâu kí tự (đếm tần suất, xâu đối xứng, tách/ghép xâu), hàm đệ quy hoặc hàm có tham số và biến cục bộ/toàn cục (\`global\`).`;
        }

        const isChemistry = selectedSubject === 'Hóa học' || 
                            matrixPromptData.toLowerCase().includes('hóa học') || 
                            matrixPromptData.toLowerCase().includes('hóa hữu cơ') ||
                            matrixPromptData.toLowerCase().includes('hydrocarbon') ||
                            matrixPromptData.toLowerCase().includes('ester') ||
                            matrixPromptData.toLowerCase().includes('alcohol') ||
                            matrixPromptData.toLowerCase().includes('amine');

        const isMath = selectedSubject === 'Toán học' ||
                       matrixPromptData.toLowerCase().includes('toán học') ||
                       matrixPromptData.toLowerCase().includes('đại số') ||
                       matrixPromptData.toLowerCase().includes('hình học') ||
                       matrixPromptData.toLowerCase().includes('giải tích') ||
                       matrixPromptData.toLowerCase().includes('đạo hàm') ||
                       matrixPromptData.toLowerCase().includes('tích phân');

        const isPhysics = selectedSubject === 'Vật lí' ||
                          matrixPromptData.toLowerCase().includes('vật lí') ||
                          matrixPromptData.toLowerCase().includes('cơ học') ||
                          matrixPromptData.toLowerCase().includes('dao động') ||
                          matrixPromptData.toLowerCase().includes('sóng cơ') ||
                          matrixPromptData.toLowerCase().includes('nhiệt học') ||
                          matrixPromptData.toLowerCase().includes('điện từ');

        const isBiology = selectedSubject === 'Sinh học' ||
                          matrixPromptData.toLowerCase().includes('sinh học') ||
                          matrixPromptData.toLowerCase().includes('di truyền') ||
                          matrixPromptData.toLowerCase().includes('tế bào') ||
                          matrixPromptData.toLowerCase().includes('hardy-weinberg') ||
                          matrixPromptData.toLowerCase().includes('punnett');

        let subjectDisplayName = 'Tin học';
        if (isChemistry) subjectDisplayName = 'Hóa học';
        else if (isMath) subjectDisplayName = 'Toán học';
        else if (isPhysics) subjectDisplayName = 'Vật lí';
        else if (isBiology) subjectDisplayName = 'Sinh học';

        let expertRole = `Bạn là Chuyên gia Giáo dục xuất sắc 10 năm liên tiếp ra đề thi Tốt nghiệp THPT và kiểm tra môn Tin học cho Bộ Giáo dục và Đào tạo (Cục Quản lý Chất lượng).
Hãy tạo ĐỀ KIỂM TRA PHIÊN BẢN SỐ ${versionIndex + 1} tuân thủ nghiêm ngặt Hướng dẫn Tập huấn Xây dựng Câu hỏi Thi TN THPT Môn Tin học từ 2025 của Bộ GD&ĐT.`;

        let competencyInstruction = `2. **THÀNH PHẦN NĂNG LỰC & CHỈ BÁO (Trang 15-24):**
   - Đánh giá đúng 3 thành phần năng lực Tin học trọng tâm: 
     + **NLa**: Sử dụng và quản lý các phương tiện CNTT & TT (chỉ báo AC1-AC8, AI1-AI2, AS1-AS3).
     + **NLb**: Ứng xử phù hợp trong môi trường số (chỉ báo BC1-BC7).
     + **NLc**: Giải quyết vấn đề với sự hỗ trợ của máy tính & CNTT (chỉ báo CC1-CC9, CI1-CI2, CS1-CS5).`;

        if (isChemistry) {
          expertRole = `Bạn là Chuyên gia Giáo dục xuất sắc 10 năm liên tiếp ra đề thi Tốt nghiệp THPT và kiểm tra môn Hóa học cho Bộ Giáo dục và Đào tạo (Cục Quản lý Chất lượng).
Hãy tạo ĐỀ KIỂM TRA PHIÊN BẢN SỐ ${versionIndex + 1} tuân thủ nghiêm ngặt Hướng dẫn Tập huấn Xây dựng Câu hỏi Thi TN THPT Môn Hóa học từ 2025 của Bộ GD&ĐT.`;
          competencyInstruction = `2. **THÀNH PHẦN NĂNG LỰC HÓA HỌC TRỌNG TÂM:**
   - Đánh giá đúng 3 thành phần năng lực Hóa học:
     + **NL_hh1 (Nhận thức hóa học)**: Nhận biết, phân loại, giải thích các khái niệm, quy luật, liên kết, danh pháp, cấu tạo phân tử, đồng phân, tính chất hóa học.
     + **NL_hh2 (Tìm hiểu thế giới tự nhiên dưới góc độ hóa học)**: Quan sát, thu thập dữ liệu, phân tích hiện tượng thí nghiệm, cơ chế phản ứng, phương pháp tách biệt và tinh chế.
     + **NL_hh3 (Vận dụng kiến thức, kĩ năng đã học)**: Tính toán định lượng hóa học, bài toán hiệu suất, tổng hợp hữu cơ, giải quyết các vấn đề thực tiễn đời sống, sản xuất, bảo vệ môi trường.`;
        } else if (isMath) {
          expertRole = `Bạn là Chuyên gia Giáo dục xuất sắc 10 năm liên tiếp ra đề thi Tốt nghiệp THPT và kiểm tra môn Toán học cho Bộ Giáo dục và Đào tạo (Cục Quản lý Chất lượng).
Hãy tạo ĐỀ KIỂM TRA PHIÊN BẢN SỐ ${versionIndex + 1} tuân thủ nghiêm ngặt Hướng dẫn Tập huấn Xây dựng Câu hỏi Thi TN THPT Môn Toán học từ 2025 của Bộ GD&ĐT.`;
          competencyInstruction = `2. **THÀNH PHẦN NĂNG LỰC TOÁN HỌC TRỌNG TÂM:**
   - Đánh giá đúng 3 thành phần năng lực Toán học:
     + **Tư duy và lập luận toán học**: Thực hiện các thao tác tư duy (so sánh, phân tích, tổng hợp), lập luận logic, chứng minh toán học.
     + **Mô hình hóa toán học**: Chuyển biến vấn đề thực tiễn thành bài toán toán học, thiết lập hàm số, phương trình, hệ phương trình, bài toán tối ưu.
     + **Giải quyết vấn đề toán học**: Sử dụng các công cụ giải tích, đại số, hình học không gian Oxyz, xác suất - thống kê để tìm lời giải chính xác.`;
        } else if (isPhysics) {
          expertRole = `Bạn là Chuyên gia Giáo dục xuất sắc 10 năm liên tiếp ra đề thi Tốt nghiệp THPT và kiểm tra môn Vật lí cho Bộ Giáo dục và Đào tạo (Cục Quản lý Chất lượng).
Hãy tạo ĐỀ KIỂM TRA PHIÊN BẢN SỐ ${versionIndex + 1} tuân thủ nghiêm ngặt Hướng dẫn Tập huấn Xây dựng Câu hỏi Thi TN THPT Môn Vật lí từ 2025 của Bộ GD&ĐT.`;
          competencyInstruction = `2. **THÀNH PHẦN NĂNG LỰC VẬT LÍ TRỌNG TÂM:**
   - Đánh giá đúng 3 thành phần năng lực Vật lí:
     + **Nhận thức vật lí**: Nắm vững các khái niệm, quy luật, định luật cơ học, nhiệt học, điện từ, dao động, sóng và vật lí hạt nhân.
     + **Tìm hiểu thế giới tự nhiên dưới góc độ vật lí**: Đọc và phân tích đồ thị thực nghiệm, xử lý số liệu đo đạc, sai số thí nghiệm.
     + **Vận dụng kiến thức, kĩ năng đã học**: Vận dụng các định luật vật lí để giải thích hiện tượng tự nhiên và giải quyết bài toán kĩ thuật, công nghệ.`;
        } else if (isBiology) {
          expertRole = `Bạn là Chuyên gia Giáo dục xuất sắc 10 năm liên tiếp ra đề thi Tốt nghiệp THPT và kiểm tra môn Sinh học cho Bộ Giáo dục và Đào tạo (Cục Quản lý Chất lượng).
Hãy tạo ĐỀ KIỂM TRA PHIÊN BẢN SỐ ${versionIndex + 1} tuân thủ nghiêm ngặt Hướng dẫn Tập huấn Xây dựng Câu hỏi Thi TN THPT Môn Sinh học từ 2025 của Bộ GD&ĐT.`;
          competencyInstruction = `2. **THÀNH PHẦN NĂNG LỰC SINH HỌC TRỌNG TÂM:**
   - Đánh giá đúng 3 thành phần năng lực Sinh học:
     + **Nhận thức sinh học**: Trình bày kiến thức cốt lõi về di truyền phân tử, tế bào, quy luật Menđen, phả hệ, quần thể, sinh thái.
     + **Tìm hiểu thế giới sống**: Phân tích sơ đồ lai, giải thích cơ chế biến dị, đột biến, quan sát hiện tượng sinh học tự nhiên.
     + **Vận dụng kiến thức, kĩ năng đã học**: Tính toán tần số alen, khung Punnett, ứng dụng chọn giống cây trồng vật nuôi, y học di truyền.`;
        }

        return `${expertRole}

**CÁC NGUYÊN TẮC CỐT LÕI BẮT BUỘC:**
1. **BỐI CẢNH CÓ Ý NGHĨA (Trang 10-13):**
   - Mọi câu hỏi (đặc biệt là câu Đúng/Sai và tình huống) PHẢI được đặt trong Bối cảnh có ý nghĩa (theo Leen Pil, 2011) với ngữ liệu thực tiễn đời sống, khoa học công nghệ, ứng dụng doanh nghiệp hoặc dữ liệu thực nghiệm thực tế (như hệ thống thí nghiệm hóa học, dược phẩm y tế, tổng hợp công nghiệp, môi trường sinh thái, vật liệu mới, chuyển động vật lí, đồ thị toán học, mô hình di truyền sinh học, phân tích mã lệnh Python/C++).
   - Hạn chế tối đa các câu hỏi chấp nhận nhiều giả sử, giả định thuần túy lý thuyết xa rời thực tiễn.

${competencyInstruction}

3. **CHUẨN ĐỘNG TỪ TƯ DUY & ĐỘ DÀI CÂU HỎI MẶC ĐỊNH THEO MỨC ĐỘ (BẮT BUỘC TUÂN THỦ NGHIÊM NGẶT):**
   - Sử dụng chính xác tập động từ mô tả mức độ cần đạt của Bộ GD&ĐT:
     + **BIẾT**: Biết được, Nhận biết được, Chỉ ra được, Thực hiện được (thao tác).
     + **HIỂU**: Diễn tả/Diễn đạt được, Mô tả được, Trình bày được, Phát biểu được, Nêu được, Hiểu được, Tìm hiểu được, Mô phỏng được, Biểu diễn được, Phân tích được, Đọc hiểu được, So sánh được, Đánh giá được.
     + **VẬN DỤNG**: Cắt được, Chuẩn bị được, Thể hiện được, Dùng được, Chạy thử được, Cài đặt được, Kết nối được, Khai thác được, Lắp ráp được, Xác định được, Chia được, Chọn được, Thiết lập được, Vận dụng được, Thực hiện được, Bảo vệ được, Hợp tác được, Kiểm thử được, Viết được (chương trình).
   - **QUY ĐỊNH MẶC ĐỊNH ĐỘ DÀI NỘI DUNG CÂU HỎI THEO TỪNG MỨC ĐỘ (tính theo khổ A4, font Times New Roman 13pt, không tính khối mã nguồn/bảng số liệu nếu có):**
     + **Mức BIẾT:** Đúng **1 dòng** (ngắn gọn, súc tích, khoảng 12–18 từ; hỏi trực diện, tuyệt đối không viết dài sang dòng thứ 2).
     + **Mức HIỂU:** Đúng **2 dòng** (khoảng 25–38 từ; trình bày đủ dữ kiện/ngữ cảnh ngắn gọn để phân tích, so sánh hoặc suy luận).
     + **Mức VẬN DỤNG:** Từ **2 đến 3 dòng** (khoảng 35–55 từ; nêu gọn gàng tình huống thực tiễn, thông số tính toán hoặc yêu cầu giải quyết vấn đề, tuyệt đối không viết lan man vượt quá 3 dòng).
   - Áp dụng đồng nhất quy chuẩn độ dài này cho câu dẫn Phần I (Nhiều lựa chọn), câu hỏi Phần III (Trả lời ngắn) và từng ý phát biểu a), b), c), d) của Phần II (Đúng/Sai) theo đúng mức độ nhận thức tương ứng.

4. **KỸ THUẬT BIÊN SOẠN CÂU HỎI D1 & D2 (Trang 6, 7, 8):**
   - **Đối với Câu hỏi D1 (Trắc nghiệm 4 lựa chọn - Trang 6, 7):**
     + *Độ dài số từ tương đồng:* 4 phương án A, B, C, D phải có số từ xấp xỉ nhau (ví dụ: 6-8 từ), không để phương án đúng quá dài hay quá ngắn so với các phương án nhiễu.
     + *Song hành ngữ pháp:* Tất cả các phương án phải cùng cấu trúc ngữ pháp (ví dụ: cùng bắt đầu bằng động từ hành động: *Xây dựng...*, *Tư vấn...*, *Thiết lập...*, *Nghiên cứu...*).
     + *Câu dẫn chuẩn mực:* Gồm đầy đủ Chủ ngữ + Vị ngữ, dùng từ liên kết như *"trong hệ thống nào sau đây?"*, *"công việc chính nào sau đây?"* để nối mạch lạc tới các đáp án; tuân thủ nghiêm độ dài (Biết: 1 dòng; Hiểu: 2 dòng; Vận dụng: 2–3 dòng).
   - **Đối với Câu hỏi D2 (Trắc nghiệm Đúng/Sai từ Ngữ cảnh - Trang 8):**
     + *Ngữ cảnh thực tế:* Đoạn văn dẫn ngắn gọn (2–3 dòng) mô tả cô đọng một tình huống thực tiễn (ví dụ: mô hình mạng máy tính công ty, cơ sở dữ liệu quản lý, bài toán xử lý dữ liệu, v.v.).
     + *Từ liên kết (Anchor words):* Mỗi ý a), b), c), d) PHẢI chứa các từ khóa neo liên kết trực tiếp với các thực thể trong đoạn ngữ cảnh.
     + *Phân tầng nhận thức & độ dài từng ý:*
       - Ý a (Biết – 1 dòng): Nhận biết khái niệm liên kết trực tiếp với ngữ cảnh.
       - Ý b (Hiểu – 2 dòng): Phân tích đặc điểm/thông số kỹ thuật gắn với ngữ cảnh.
       - Ý c (Hiểu/Vận dụng – 2 dòng): Đưa ra tình huống mới trong bối cảnh và kiểm tra phương án giải quyết vấn đề.
       - Ý d (Vận dụng – 2 đến 3 dòng): Đề xuất giải pháp kỹ thuật cụ thể để giải quyết trọn vẹn vấn đề thực tế.

5. **DẠNG THỨC VÀ SỐ LƯỢNG CÂU HỎI THEO MA TRẬN:**
   ${totalMc > 0 ? `- Phần I (MCQ): Gồm ${totalMc} câu hỏi nhiều lựa chọn D1.` : ''}
   ${totalTf > 0 ? `- Phần ${tfPartRoman || 'II'} (Đúng/Sai): Gồm đúng ${numTfQuestions} câu hỏi trắc nghiệm Đúng/Sai (từ Câu 1 đến Câu ${numTfQuestions}). Mỗi câu bắt buộc có 1 đoạn văn dẫn ngữ cảnh thực tế và 4 lệnh hỏi ý a), b), c), d).` : ''}
   ${totalSa > 0 ? `- Phần ${saPartRoman || 'III'} (Trả lời ngắn): Gồm đúng ${totalSa} câu hỏi trắc nghiệm trả lời ngắn (từ Câu 1 đến Câu ${totalSa}). MỖI CÂU BẮT BUỘC là bài toán/tình huống tính toán hoặc đọc kết quả số học mà đáp án cuối cùng PHẢI là chuỗi số có ĐÚNG 4 KÍ TỰ (tính cả dấu "-" và dấu "," thập phân nếu có; ví dụ: 1024, -256, 12,5, -2,5), KHÔNG chứa chữ cái hay đơn vị đo.` : ''}
   ${totalEssay > 0 ? `- Phần ${essayPartRoman || 'IV'} (Tự luận): Gồm ${totalEssay} câu hỏi tự luận. ĐẶC BIỆT: Sau MỖI câu hỏi tự luận, BẮT BUỘC PHẢI CÓ NGAY phần Lời giải chi tiết và Biểu điểm chấm điểm cụ thể (có các bước giải, đáp án hoàn chỉnh, mã nguồn/thao tác/phương trình chi tiết).` : ''}

6. **[QUY CHUẨN HIỂN THỊ CÔNG THỨC TOÁN & TIN HỌC - KHOA HỌC TỰ NHIÊN] (BẮT BUỘC TUÂN THỦ NGHIÊM NGẶT):**
   Khi ra đề, giải bài hoặc trình bày kiến thức, hãy tự động tuân thủ nghiêm ngặt các quy tắc định dạng hiển thị LaTeX chuẩn KaTeX sau:

   **QUY TẮC 1: QUY TẮC CHUNG (Render LaTeX chuẩn KaTeX):**
   - MỌI công thức, lũy thừa, phân số, chỉ số hệ cơ số, biểu thức tính toán, bất đẳng thức, độ phức tạp thuật toán BẮT BUỘC bọc trong dấu \`$...$\` (cùng dòng) hoặc \`$$...$$\` (dòng riêng). TUYỆT ĐỐI KHÔNG để lệnh LaTeX trần (như \`\\frac{a}{b}\`, \`2^{10}\`, \`\\times\`, \`\\log_2 n\`) ở ngoài cặp dấu \`$\`.
   - Tuyệt đối không đặt dấu cách sát ký tự \`$\` (viết đúng: \`$x = 1$\`, không viết: \`$ x = 1 $\`).
   - BẮT BUỘC bọc ngoặc nhọn \`{...}\` cho mọi số mũ hoặc chỉ số có từ 2 kí tự trở lên hoặc có dấu âm: viết đúng \`$2^{10}$\`, \`$2^{24}$\`, \`$10^{-6}$\`, \`$(10110)_2$\`, \`$(2A)_{16}$\`, \`$(255)_{10}$\`; TUYỆT ĐỐI KHÔNG viết \`$2^10$\`, \`$10^-6$\`, \`$(2A)_16$\` hay trộn thẻ HTML \`<sup>\`/\`<sub>\` vào trong \`$...$\`.
   - Đơn vị đo lường và từ ngữ giải thích phải đặt NGOÀI \`$...$\` hoặc bọc trong \`\\text{...}\` (VD: \`$1024\\text{ KB}$\` hoặc \`$1024$ KB\`, KHÔNG viết \`$1024 KB$\`).
   - KHÔNG dùng ký hiệu tiền tệ \`$\` trong văn bản bài toán (hãy viết \`USD\`, VD: \`50 USD\`) để tránh xung đột với ký hiệu công thức toán.
   - KHÔNG bọc công thức toán trong khối code (code block \`\`\`, \`...\`, \`<pre>\`, \`<code>\`); chỉ dùng khối code cho mã nguồn lập trình (Python, C++, SQL, HTML, CSS).

   **QUY TẮC 2: TOÁN HỌC & TIN HỌC:**
   - Phân số dùng \`\\frac{a}{b}\`, phép nhân dùng \`\\times\` hoặc \`\\cdot\`, chia lấy nguyên/làm tròn dùng \`\\lfloor ... \\rfloor\` / \`\\lceil ... \\rceil\`, căn thức dùng \`\\sqrt{x}\`, bất đẳng thức dùng \`\\le\`, \`\\ge\`, \`\\neq\`, logarit dùng \`\\log_2 n\`, độ phức tạp thuật toán dùng \`$O(n \\log_2 n)$\`, \`$O(n^2)$\`, tổng dùng \`$\\sum_{i=1}^{n} i$\`, phép toán logic dùng \`\\neg\`, \`\\land\`, \`\\lor\`, \`\\oplus\`.
   - Ví dụ chuẩn Tin học: \`$\\frac{1920 \\times 1080 \\times 24}{8 \\times 1024} = 6075\\text{ KB}$\`, \`$(101101)_2 = (45)_{10}$\`, \`$2^{10} = 1024$\`, \`$0 \\le i < n$\`.

   **QUY TẮC 3: VẬT LÝ:**
   - Đơn vị đo lường BẮT BUỘC để ở dạng chữ đứng bằng lệnh \\text{...} (Ví dụ: $v = 10\\text{ m/s}$, không để $10 m/s$; $g = 9.8\\text{ m/s}^2$; $A = 50\\text{ J}$; $P = 100\\text{ W}$; $R = 10\\ \\Omega$).
   - Thể hiện rõ ký hiệu vector (\\vec{F} hoặc \\mathbf{F}, \\vec{v}, \\vec{a}, \\vec{p}) và các ký tự Hy Lạp (\\Delta, \\lambda, \\omega, \\Omega, \\alpha, \\varphi, \\varepsilon).

   **QUY TẮC 4: HOÁ HỌC:**
   - Dùng LaTeX để viết phương trình, công thức ion và chất kết tủa/bay hơi:
     + Ví dụ: $2\\text{H}_2 + \\text{O}_2 \\xrightarrow{t^\\circ} 2\\text{H}_2\\text{O}$
     + Ví dụ ion: $\\text{Fe}^{3+} + 3\\text{OH}^- \\rightarrow \\text{Fe(OH)}_3 \\downarrow$
     + Phản ứng thuận nghịch dùng \\rightleftharpoons ($\\rightleftharpoons$). Mũi tên bay hơi dùng \\uparrow ($\\uparrow$).
   - Hóa hữu cơ: Trình bày công thức cấu tạo thu gọn có liên kết rõ ràng (Ví dụ: $\\text{CH}_3-\\text{CH}=\\text{CH}_2$, $\\text{CH}\\equiv\\text{CH}$, $\\text{CH}_3-\\text{CH}_2-\\text{OH}$, $\\text{CH}_3-\\text{COO}-\\text{CH}_2-\\text{CH}_3$, $\\text{H}_2\\text{N}-\\text{CH}_2-\\text{COOH}$).
   - Vẽ cấu trúc phân tử bằng định dạng mã SVG để hiển thị: Nếu cần vẽ cấu trúc mạch phức tạp/vòng (vòng benzen, toluene, phenol, glucose, peptide...), hãy xuất dạng mã SVG (<svg ...>...</svg>) rõ ràng sắc nét, không vẽ bằng text/ASCII méo mó, TUYỆT ĐỐI KHÔNG bọc SVG trong khối code markdown.

   **QUY TẮC 5: SINH HỌC:**
   - Các bài toán DNA/RNA, tần số alen (Hardy-Weinberg $p^2 + 2pq + q^2 = 1$) phải dùng định dạng LaTeX toán học chuẩn.
   - Ghi rõ chiều đầu-cuối của chuỗi phân tử (ví dụ: $5'\\text{-AUG- }3'$).
   - Các phép lai di truyền (P, F1, F2), quy luật phân ly hoặc khung Punnett BẮT BUỘC trình bày bằng bảng Markdown (Markdown Table) để dễ quan sát kiểu gen và tỉ lệ (hệ thống sẽ tự động chuyển thành bảng hiển thị sắc nét).

**YÊU CẦU CỤ THỂ VỀ ĐỘ KHÓ VÀ TÍNH SÁNG TẠO:**
${difficultyInstruction}
${chuDe1Instruction}
${chuDe4Tin12Instruction}
${chuDe5Tin10Instruction}
- Đây là đề số ${versionIndex + 1} trong bộ đề. Các câu hỏi, tình huống thực tế PHẢI HOÀN TOÀN KHÁC BIỆT, độc đáo, không trùng lặp.
- TUYỆT ĐỐI KHÔNG hiển thị mã câu hỏi (như [Mã: ...]) trong bất kỳ câu hỏi nào.
- TUYỆT ĐỐI KHÔNG tạo các câu hỏi liên quan đến thư viện \`time\` (như \`import time\`, \`time.sleep()\`).

**QUY TẮC ĐẢO VÀ PHÂN BỔ ĐÁP ÁN ĐÚNG (BẮT BUỘC - ĐẢO LIÊN TỤC VÀ KHÔNG ĐƯỢC RẬP KHUÔN):**
- **Đối với Phần I (Trắc nghiệm 4 lựa chọn D1):** 
  + Vị trí của phương án đúng (phương án có gạch chân <u>) BẮT BUỘC PHẢI ĐẢO VỊ TRÍ VÀ PHÂN BỔ ĐỀU NGẪU NHIÊN giữa A, B, C, D (khoảng 25% số câu có đáp án đúng là A, 25% là B, 25% là C, 25% là D).
  + TUYỆT ĐỐI KHÔNG để đáp án đúng chỉ tập trung ở A hay B. Hãy đảo vị trí đáp án đúng liên tục giữa các câu (VD: Câu 1 là C, Câu 2 là A, Câu 3 là D, Câu 4 là B, Câu 5 là D, Câu 6 là B,...).

- **ĐẶC BIỆT BẮT BUỘC CHO PHẦN II (Trắc nghiệm Đúng/Sai D2) - ĐẢO ĐÁP ÁN LIÊN TỤC:**
  + Người dùng yêu cầu đáp án của các ý trong Phần II PHẢI ĐẢO LIÊN TỤC, tuyệt đối không lặp lại một mẫu đơn điệu (như tất cả các câu đều ĐSĐS hoặc ĐĐSS).
  + Bạn BẮT BUỘC PHẢI THIẾT KẾ nội dung phát biểu của 4 ý a), b), c), d) cho từng câu trong Phần II theo ĐÚNG SƠ ĐỒ ĐÁP ÁN ĐÃ ĐƯỢC BỐC NGẪU NHIÊN CHO ĐỀ SỐ ${versionIndex + 1} DƯỚI ĐÂY:
${tfPlan.planText}

  + **Quy cách thể hiện trong HTML đề thi:**
    - Ý có đáp án ĐÚNG: Gạch chân ký hiệu ý: <u>a)</u>, <u>b)</u>, <u>c)</u> hoặc <u>d)</u>. Nội dung phát biểu phải là nhận định hoàn toàn đúng đắn, chính xác.
    - Ý có đáp án SAI: TUYỆT ĐỐI KHÔNG gạch chân (viết dạng thường a), b), c) hoặc d)). Nội dung phát biểu phải chứa lỗi sai rõ ràng hoặc tinh vi (như sai số liệu, sai khái niệm, nhầm công thức, đảo chiều biến thiên...).
    - Giữa các câu trong đề và giữa các đề khác nhau, đáp án Đúng/Sai liên tục thay đổi phong phú theo đúng sơ đồ trên.
${totalSa > 0 ? `
- **ĐẶC BIỆT BẮT BUỘC CHO PHẦN ${saPartRoman || 'III'} (Trắc nghiệm Trả lời ngắn) — QUY CHUẨN ĐÚNG 4 KÍ TỰ SỐ (PHIẾU TRẢ LỜI TRẮC NGHIỆM):**
  + MỌI câu hỏi trong Phần ${saPartRoman || 'III'} (cả ${totalSa} câu) BẮT BUỘC phải có đáp án là một giá trị SỐ có TỔNG ĐỘ DÀI ĐÚNG BẰNG 4 KÍ TỰ (chỉ gồm chữ số 0–9, dấu trừ "-" nếu là số âm và dấu phẩy "," nếu là số thập phân):
    1. Số nguyên dương (không có "-", không có ","): BẮT BUỘC có ĐÚNG 4 chữ số (từ 1000 đến 9999; ví dụ: 1024, 2048, 1536, 4096). TUYỆT ĐỐI KHÔNG ra đáp án số nguyên dương có 1, 2, 3 chữ số (như 8, 64, 256) hoặc từ 5 chữ số trở lên (như 10000).
    2. Số nguyên âm (có dấu "-"): dấu "-" + ĐÚNG 3 chữ số (từ -999 đến -100; ví dụ: -128, -256, -512).
    3. Số thập phân dương (có dấu ","): ĐÚNG 3 chữ số + 1 dấu phẩy "," (ví dụ: 12,5 hoặc 3,75 hoặc 0,25). BẮT BUỘC dùng dấu phẩy "," ngăn cách phần thập phân (không dùng dấu chấm ".").
    4. Số thập phân âm (có cả dấu "-" và dấu ","): dấu "-" + ĐÚNG 2 chữ số + 1 dấu phẩy "," (ví dụ: -2,5 hoặc -1,5 hoặc -0,5).
  + TUYỆT ĐỐI KHÔNG dùng chữ cái, từ khóa, chuỗi văn bản hay đơn vị đo trong đáp án (ví dụ: KHÔNG ghi "1024 KB", "True", "SELECT", "Python"). Đơn vị tính và yêu cầu làm tròn (nếu có) phải ghi rõ trong đề bài; phần đáp án chỉ ghi duy nhất chuỗi 4 kí tự hợp lệ.
  + Hãy chủ động thiết kế số liệu bài toán Tin học (tính dung lượng ảnh/âm thanh/bộ nhớ theo bit/byte/KB/MB, theo dõi giá trị biến số học trong đoạn code Python, chuyển đổi hệ cơ số, tính tốc độ truyền dữ liệu, tổng/số lượng kết quả truy vấn CSDL...) sao cho kết quả cuối cùng tự nhiên ra đúng 4 kí tự hợp lệ. Bắt buộc đếm lại số kí tự (phải đúng bằng 4) cho từng câu trước khi xuất kết quả.` : ''}

${isEnglishMode ? `
**MANDATORY LANGUAGE REQUIREMENT — 100% ACADEMIC ENGLISH EXAM:**
- Write the ENTIRE exam paper (title, part headings, questions, options, contexts, statements, short-answer questions, answers, and explanations) in clear, natural, standard academic **ENGLISH** for High School Informatics / Computer Science (do NOT mix Vietnamese into the exam HTML).
- Translate all topic concepts, programming tasks, data/storage calculations, networking, database, and algorithmic requirements from the Vietnamese matrix below into accurate international Computer Science English terminology.
- **STRICT MATH & LATEX FORMATTING:** Wrap ALL math formulas, exponents, base conversions, fractions, inequalities, and Big-O expressions in \`$...$\` (inline) or \`$$...$$\` (display). ALWAYS brace multi-character exponents/subscripts (\`$2^{10}$\`, \`$(10110)_2$\`, \`$(2A)_{16}$\`, \`$O(n \\log_2 n)$\`, \`$\\frac{1920 \\times 1080 \\times 24}{8 \\times 1024}$\`). Put units outside \`$...$\` or inside \`\\text{...}\`. NEVER use \`$\` for currency (write \`USD\` instead), NEVER mix HTML \`<sup>\`/\`<sub>\` inside \`$...$\`, and NEVER wrap math in backticks or \`<code>\`.
- **MANDATORY QUESTION LENGTH BY COGNITIVE LEVEL (A4, 13pt Times New Roman, excluding code blocks/tables):** Knowledge = strictly **1 line** (~12–18 words); Comprehension = strictly **2 lines** (~25–38 words); Application = **2 to 3 lines** (~35–55 words). Keep all prompts and statements concise within these limits.
- Number questions restarting from **Question 1** in each PART (PART I: Question 1 to ${totalMc}; PART II: Question 1 to ${numTfQuestions}; ${totalSa > 0 ? `PART ${saPartRoman}: Question 1 to ${totalSa}; ` : ''}${totalEssay > 0 ? `PART ${essayPartRoman}: Question 1 to ${totalEssay}` : ''}).
- HTML Structure:
  - Wrap with: <div style="font-family: 'Times New Roman', serif; font-size: 13pt; line-height: 1.5; text-align: justify;">
  - Title: <h3 style="text-align: center; font-weight: bold;">INFORMATICS TEST - GRADE ${selectedGrade} (VERSION ${versionIndex + 1})</h3>
  - Subtitle: <p style="text-align: center; font-style: italic; margin-bottom: 20px;">(English Informatics Assessment • Multiple Choice, True/False &amp; Short Answer)</p>
${partTitles}  - Multiple Choice question: <div style="margin-bottom: 15px;"><b>Question 1:</b> (Knowledge) Question text...<br>A. Option A<br><u>B.</u> Correct option (underline ONLY the correct letter)<br>C. Option C<br>D. Option D${detailExplanationPatternMC}</div>
  - True/False question: <div style="margin-bottom: 15px;"><b>Question 1:</b> Realistic context...<br><u>a)</u> (or a) if FALSE) Statement a... (Knowledge)${detailExplanationPatternTF}<br>b) (or <u>b)</u> if TRUE) Statement b... (Comprehension)${detailExplanationPatternTF}<br>c) (or <u>c)</u> if TRUE) Statement c... (Application)${detailExplanationPatternTF}<br><u>d)</u> (or d) if FALSE) Statement d... (Application)${detailExplanationPatternTF}</div>
${totalSa > 0 ? `  - Short Answer question: <div style="margin-bottom: 15px;"><b>Question 1:</b> (Knowledge) Concise numeric problem (state unit and rounding requirement in the question stem if applicable) whose exact answer has strictly 4 characters (4 digits like 1024; or "-" + 3 digits like -256; or 3 digits + "," like 12,5; or "-" + 2 digits + "," like -2,5; NO words or units in the answer)...<br><b><i>Answer:</i></b> <u>1024</u>${detailExplanationPatternMC}</div>` : ''}
${totalEssay > 0 ? `  - Constructed-Response question: <div style="margin-bottom: 20px;"><b>Question 1:</b> (1.0 point) <i>[Level: Knowledge]</i> Question content...<br><div style="margin-top: 8px; margin-bottom: 12px; padding: 10px 14px; background-color: #f8fafc; border-left: 3px solid #2563eb; font-size: 12pt;"><b><i>Solution:</i></b><br>- Detailed step-by-step solution.<br>- <b><i>Marking Scheme:</i></b> Clear grading rubric.</div></div>` : ''}
` : `
**YÊU CẦU VỀ ĐỊNH DẠNG HTML (ĐỂ COPY SANG WORD KHÔNG LỖI):**
- ĐẦU RA PHẢI LÀ MÃ HTML NGUYÊN BẢN. Tuyệt đối không dùng Markdown (không dùng **, ##, [ ]).
- Sử dụng font Times New Roman, size 13pt, căn đều hai bên (text-align: justify).
- Đánh số câu hỏi: Bắt đầu lại từ Câu 1 cho mỗi PHẦN (Phần I có Câu 1 đến ${totalMc}; Phần II có Câu 1 đến ${numTfQuestions}${totalSa > 0 ? `; Phần ${saPartRoman} có Câu 1 đến ${totalSa}` : ''}${totalEssay > 0 ? `; Phần ${essayPartRoman} có Câu 1 đến ${totalEssay}` : ''}).
- Cấu trúc HTML:
  - Bao quanh bằng: <div style="font-family: 'Times New Roman', serif; font-size: 13pt; line-height: 1.5; text-align: justify;">
  - Tiêu đề: <h3 style="text-align: center; font-weight: bold;">ĐỀ KIỂM TRA MÔN ${subjectDisplayName.toUpperCase()} LỚP ${selectedGrade} (ĐỀ SỐ ${versionIndex + 1})</h3>
  - Chú thích: <p style="text-align: center; font-style: italic; margin-bottom: 20px;">(Theo định dạng đề thi đánh giá năng lực - Bộ GD&ĐT)</p>
${partTitles}  - Câu trắc nghiệm nhiều lựa chọn: <div style="margin-bottom: 15px;"><b>Câu 1:</b> (Biết) Nội dung câu hỏi...<br>A. Nội dung A<br><u>B.</u> Đáp án đúng (Gạch chân chữ cái đầu)<br>C. Nội dung C<br>D. Nội dung D${detailExplanationPatternMC}</div>
  - Câu trắc nghiệm đúng sai: <div style="margin-bottom: 15px;"><b>Câu 1:</b> Bối cảnh thực tiễn...<br><u>a)</u> (hoặc a) nếu SAI) Phát biểu a... (Biết)${detailExplanationPatternTF}<br>b) (hoặc <u>b)</u> nếu ĐÚNG) Phát biểu b... (Hiểu)${detailExplanationPatternTF}<br>c) (hoặc <u>c)</u> nếu ĐÚNG) Phát biểu c... (Hiểu/Vận dụng)${detailExplanationPatternTF}<br><u>d)</u> (hoặc d) nếu SAI) Phát biểu d... (Vận dụng)${detailExplanationPatternTF}</div>
${totalSa > 0 ? `  - Câu trắc nghiệm trả lời ngắn: <div style="margin-bottom: 15px;"><b>Câu 1:</b> (Biết) Nội dung câu hỏi tính toán/kết quả số (ghi rõ đơn vị và quy tắc làm tròn trong đề bài nếu có)...<br><b><i>Đáp án:</i></b> <u>1024</u> (CHỈ ghi đúng 4 kí tự số, kể cả dấu "-" và dấu "," nếu có; VD: 1024, -256, 12,5, -2,5; KHÔNG ghi đơn vị hay chữ)${detailExplanationPatternMC}</div>` : ''}
${totalEssay > 0 ? `  - Câu hỏi tự luận (kèm lời giải sau mỗi câu): <div style="margin-bottom: 20px;"><b>Câu 1:</b> (1.0 điểm) <i>[Mức độ: Nhận biết]</i> Nội dung câu hỏi tự luận...<br><div style="margin-top: 8px; margin-bottom: 12px; padding: 10px 14px; background-color: #f8fafc; border-left: 3px solid #2563eb; font-size: 12pt;"><b><i>Lời giải:</i></b><br>- Nội dung lời giải chi tiết từng bước, phương trình phản ứng, cấu trúc phân tử (nếu có vẽ SVG), hoặc phương án trả lời đầy đủ.<br>- <b><i>Biểu điểm:</i></b> Nêu rõ tiêu chí cho điểm cụ thể.</div></div>` : ''}
`}

**MA TRẬN KIẾN THỨC BẮT BUỘC BÁM SÁT:**
${matrixPromptData}

**BẮT BUỘC: XUẤT KÈM BẢNG TỔNG HỢP ĐÁP ÁN CHÍNH XÁC 100% Ở CUỐI CÙNG:**
Sau khi viết xong toàn bộ nội dung HTML của đề thi ở trên, bạn BẮT BUỘC phải tạo thêm một khối JSON chứa BẢNG ĐÁP ÁN CHÍNH XÁC 100% của đề thi vừa tạo theo đúng cú pháp sau:
\`\`\`json_answers
{
  "mc": [
    {"q": 1, "ans": "B"},
    {"q": 2, "ans": "C"}
  ],
  "tf": ${tfPlan.jsonExample},
  "sa": [
    {"q": 1, "ans": "1024"}
  ],
  "essay": [
    {"q": 1, "ans": "Detailed solution..."}
  ]
}
\`\`\`
(Lưu ý: "mc" phải đủ ${totalMc} câu; "tf" phải đủ ${numTfQuestions} câu với mỗi câu là chuỗi 4 chữ cái ${isEnglishMode ? 'T hoặc F' : 'Đ hoặc S'} tương ứng 4 ý a, b, c, d; "sa" phải đủ ${totalSa} câu nếu có và MỖI giá trị "ans" BẮT BUỘC là chuỗi số có đúng 4 kí tự kể cả dấu "-" và dấu "," như "1024", "-256", "12,5", "-2,5" — không chứa chữ hay đơn vị; "essay" có ${totalEssay} câu nếu có).

Hãy bắt đầu tạo mã HTML hoàn chỉnh và khối json_answers cho ${isEnglishMode ? `VERSION ${versionIndex + 1} IN ENGLISH` : `ĐỀ SỐ ${versionIndex + 1}`}.`;
      };

      const delay = (ms: number) => new Promise(res => setTimeout(res, ms));
      const generatedContents: string[] = [];
      const generatedEnglishContents: (string | null)[] = [];
      const generatedKeys: ParsedAnswers[] = [];

      for (let i = 0; i < numberOfTestsToGenerate; i++) {
        setGenerationProgress(
          isBilingualMode
            ? `Đang tạo đề song ngữ ${i + 1}/${numberOfTestsToGenerate} (Tiếng Việt)...`
            : `Đang tạo đề ${i + 1}/${numberOfTestsToGenerate}...`
        );
        const tfPlan = generateDynamicTfPlan(i, numTfQuestions);
        const responseText = await callGeminiApi(
          '/api/gemini/generate',
          getPromptForVersion(i, tfPlan),
          userApiKey,
          userApiMode,
          userApiModel,
          userApiVersion,
          (msg) => setGenerationProgress(msg)
        );

        // 1. Trích xuất bảng đáp án từ khối JSON nếu có
        let parsedKey: ParsedAnswers | null = null;
        const jsonMatch = responseText.match(/```json_answers\s*([\s\S]*?)\s*```/i) ||
                          responseText.match(/```json\s*(\{[\s\S]*?"(?:mc|tf)"[\s\S]*?\})\s*```/i);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[1].trim());
            parsedKey = {
              mcAnswers: Array.isArray(parsed.mc) ? parsed.mc.map((item: any) => ({
                questionNum: Number(item.q || item.questionNum || 1),
                answer: String(item.ans || item.answer || 'A').toUpperCase().trim()
              })) : [],
              tfAnswers: Array.isArray(parsed.tf) ? parsed.tf.map((item: any) => ({
                questionNum: Number(item.q || item.questionNum || 1),
                answer: String(item.ans || item.answer || (isEnglishMode ? 'FFFF' : 'SSSS')).trim().toUpperCase()
              })) : [],
              saAnswers: Array.isArray(parsed.sa) ? parsed.sa.map((item: any) => ({
                questionNum: Number(item.q || item.questionNum || 1),
                answer: String(item.ans || item.answer || '').trim()
              })) : [],
              essayAnswers: Array.isArray(parsed.essay) ? parsed.essay.map((item: any) => ({
                questionNum: Number(item.q || item.questionNum || 1),
                answer: String(item.ans || item.answer || '')
              })) : []
            };
          } catch (e) {
            console.warn("Could not parse json_answers:", e);
          }
        }

        // 2. Làm sạch nội dung HTML để hiển thị và xuất Word
        let cleanHtml = responseText
          .replace(/```json_answers[\s\S]*?```/gi, '')
          .replace(/```json\s*\{[\s\S]*?"(?:mc|tf|sa)"[\s\S]*?\}\s*```/gi, '')
          .replace(/```json[\s\S]*?```/gi, '');

        if (cleanHtml.trim().startsWith('```html') && cleanHtml.trim().endsWith('```')) {
          cleanHtml = cleanHtml.trim().replace(/^```html\s*/i, '').replace(/\s*```$/i, '');
        } else if (cleanHtml.trim().startsWith('```') && cleanHtml.trim().endsWith('```')) {
          cleanHtml = cleanHtml.trim().replace(/^```\w*\s*/i, '').replace(/\s*```$/i, '');
        }

        cleanHtml = formatCodeBlocks(cleanHtml);

        cleanHtml = cleanHtml
          .replace(/```html/gi, '')
          .replace(/```svg/gi, '')
          .replace(/```xml/gi, '')
          .replace(/```/gi, '')
          .replace(/<span[^>]*>\s*\[\s*mã\s*:[^\]]*\]\s*<\/span>/gi, '')
          .replace(/\[\s*mã\s*:[^\]]*\]/gi, '')
          .trim();

        cleanHtml = cleanLatexCodeBlocks(cleanHtml);

        // 3. Fallback trích xuất từ HTML nếu json_answers chưa có
        const fallbackKey = extractAnswersFromHtml(cleanHtml);
        if (!parsedKey || (parsedKey.mcAnswers.length === 0 && parsedKey.tfAnswers.length === 0 && (!parsedKey.saAnswers || parsedKey.saAnswers.length === 0))) {
          parsedKey = fallbackKey;
        } else {
          if (parsedKey.mcAnswers.length === 0) parsedKey.mcAnswers = fallbackKey.mcAnswers;
          if (parsedKey.tfAnswers.length === 0) parsedKey.tfAnswers = fallbackKey.tfAnswers;
          if (!parsedKey.saAnswers || parsedKey.saAnswers.length === 0) parsedKey.saAnswers = fallbackKey.saAnswers || [];
          if (parsedKey.essayAnswers.length === 0) parsedKey.essayAnswers = fallbackKey.essayAnswers;
        }

        generatedContents.push(cleanHtml);
        generatedKeys.push(parsedKey);

        if (isBilingualMode) {
          await delay(1000);
          setGenerationProgress(`Đang tạo đề song ngữ ${i + 1}/${numberOfTestsToGenerate} (Tiếng Anh)...`);
          const translatedEnHtml = await translateExamHtml(cleanHtml, 'en');
          generatedEnglishContents.push(translatedEnHtml);
        }

        if (i < numberOfTestsToGenerate - 1) {
            await delay(1500);
        }
      }

      if (isBilingualMode) {
        setGeneratedTests(generatedContents);
        setGeneratedEnglishTests(generatedEnglishContents);
        setDisplayLanguage('bilingual');
      } else if (isEnglishMode) {
        setGeneratedEnglishTests(generatedContents);
        setGeneratedTests(new Array(generatedContents.length).fill(null));
        setDisplayLanguage('en');
      } else {
        setGeneratedTests(generatedContents);
        setGeneratedEnglishTests(new Array(generatedContents.length).fill(null));
        setDisplayLanguage('vi');
      }
      setGeneratedAnswerKeys(generatedKeys);
      setCurrentTestIndex(0);

    } catch (error) {
      console.error("Error generating test:", error);
      const apiErr = error as ApiRequestError;
      if (
        apiErr?.status === 401 ||
        apiErr?.code === 'USER_API_KEY_REQUIRED' ||
        apiErr?.code === 'API_KEY_INVALID' ||
        apiErr?.code === 'PERMISSION_DENIED'
      ) {
        setIsGeminiKeyModalOpen(true);
      }
      const errMsg = error instanceof Error && error.message ? error.message : "Đã có lỗi xảy ra. Vui lòng thử lại.";
      setGenerationError(errMsg);
    } finally {
      setIsGeneratingTest(false);
      setGenerationProgress('');
    }
  };

  const totalGeneratedTests = Math.max(generatedTests.length, generatedEnglishTests.length);

  const translateExamHtml = async (sourceContent: string, targetLang: 'en' | 'vi'): Promise<string> => {
    const targetLangLabel = targetLang === 'en' ? 'Tiếng Anh (Academic English)' : 'Tiếng Việt chuẩn sư phạm';
    const translationPrompt = `Hãy dịch đề kiểm tra sau sang ${targetLangLabel}.
- Giữ nguyên toàn bộ cấu trúc định dạng HTML, các thẻ <b>, <u>, <div>, <p>, <pre>, <code>, <table>.
- Dịch đầy đủ tiêu đề đề thi, tiêu đề từng phần (${targetLang === 'en' ? 'PART I, PART II, PART III, Question 1, Question 2...' : 'PHẦN I, PHẦN II, PHẦN III, Câu 1, Câu 2...'}), nội dung câu hỏi, phương án lựa chọn, ngữ cảnh, phát biểu và lời giải/đáp án; giữ văn phong súc tích theo đúng độ dài gốc (mức Biết: 1 dòng; mức Hiểu: 2 dòng; mức Vận dụng: 2–3 dòng).
- Giữ nguyên đánh dấu đáp án đúng bằng thẻ gạch chân <u> ở phương án đúng (A/B/C/D), ý đúng (a/b/c/d) và đáp án trả lời ngắn.
- ĐỐI VỚI ĐÁP ÁN PHẦN III (Trả lời ngắn): BẮT BUỘC giữ nguyên chính xác chuỗi 4 kí tự số trong thẻ <u>...</u> (bao gồm cả dấu "-" và dấu phẩy "," thập phân nếu có, KHÔNG đổi "," thành "." và KHÔNG thêm chữ hay đơn vị đo vào đáp án).
- TUÂN THỦ NGHIÊM NGẶT [QUY CHUẨN HIỂN THỊ CÔNG THỨC TOÁN & TIN HỌC]:
  + Giữ nguyên và định dạng chuẩn KaTeX TOÀN BỘ các công thức toán LaTeX trong $...$ (cùng dòng) và $$...$$ (dòng riêng). Tuyệt đối không đặt dấu cách sát $, luôn bọc ngoặc nhọn {...} cho số mũ/chỉ số nhiều kí tự ($2^{10}$, $(2A)_{16}$, $10^{-6}$), không trộn <sup>/<sub> vào trong $...$, và không dùng ký hiệu tiền tệ $ (viết USD).
  + Vật lí: Đơn vị đo lường bắt buộc bằng chữ đứng \\text{...}, giữ nguyên ký hiệu vector \\vec{F}, \\mathbf{F}, ký tự Hy Lạp \\Delta, \\lambda, \\omega, \\Omega.
  + Hóa học: Phương trình phản ứng, ion, công thức cấu tạo thu gọn có liên kết rõ ràng và TOÀN BỘ mã SVG vẽ cấu trúc phân tử (<svg ...>...</svg>) không được sửa đổi hay bọc vào khối code.
  + Sinh học: Bài toán DNA/RNA, tần số alen Hardy-Weinberg ($p^2 + 2pq + q^2 = 1$), chiều chuỗi $5'\\text{-AUG- }3'$, bảng lai Punnett Markdown Table.
- TUYỆT ĐỐI KHÔNG bọc công thức toán, LaTeX hoặc SVG vào trong bất kỳ khối code nào (\`\`\`, \`...\`, <code>, <pre>). Giữ nguyên định dạng $..$, $$..$$ và thẻ <svg>.
- Đầu ra là mã HTML nguyên bản, không dùng Markdown (trừ bảng Markdown di truyền nếu có).
--- HTML CẦN DỊCH ---
${sourceContent}`;

    if (!userApiKey) {
      const err = new Error('Bạn phải nhập Gemini API Key cá nhân trước khi dịch đề.') as ApiRequestError;
      err.status = 401;
      err.code = 'USER_API_KEY_REQUIRED';
      throw err;
    }
    const responseText = await callGeminiApi(
      '/api/gemini/translate',
      translationPrompt,
      userApiKey,
      userApiMode,
      userApiModel,
      userApiVersion,
      (msg) => setGenerationProgress(msg)
    );

    let cleanTranslatedHtml = (responseText || "")
      .replace(/```json_answers[\s\S]*?```/gi, '')
      .replace(/```json\s*\{[\s\S]*?"(?:mc|tf|sa)"[\s\S]*?\}\s*```/gi, '')
      .replace(/```json[\s\S]*?```/gi, '');

    if (cleanTranslatedHtml.trim().startsWith('```html') && cleanTranslatedHtml.trim().endsWith('```')) {
      cleanTranslatedHtml = cleanTranslatedHtml.trim().replace(/^```html\s*/i, '').replace(/\s*```$/i, '');
    } else if (cleanTranslatedHtml.trim().startsWith('```') && cleanTranslatedHtml.trim().endsWith('```')) {
      cleanTranslatedHtml = cleanTranslatedHtml.trim().replace(/^```\w*\s*/i, '').replace(/\s*```$/i, '');
    }

    cleanTranslatedHtml = formatCodeBlocks(cleanTranslatedHtml);

    cleanTranslatedHtml = cleanTranslatedHtml
      .replace(/```html/gi, '')
      .replace(/```svg/gi, '')
      .replace(/```xml/gi, '')
      .replace(/```/gi, '')
      .replace(/<span[^>]*>\s*\[\s*mã\s*:[^\]]*\]\s*<\/span>/gi, '')
      .replace(/\[\s*mã\s*:[^\]]*\]/gi, '')
      .trim();

    return cleanLatexCodeBlocks(cleanTranslatedHtml);
  };

  const handleSelectDisplayLanguage = async (mode: 'bilingual' | 'vi' | 'en') => {
    const hasVi = Boolean(generatedTests[currentTestIndex]);
    const hasEn = Boolean(generatedEnglishTests[currentTestIndex]);

    if (mode === 'bilingual') {
      if (hasVi && hasEn) {
        setDisplayLanguage('bilingual');
        return;
      }
      if (hasVi && !hasEn) {
        await handleTranslateTest('en', 'bilingual');
        return;
      }
      if (!hasVi && hasEn) {
        await handleTranslateTest('vi', 'bilingual');
        return;
      }
      return;
    }

    if (mode === 'en') {
      if (hasEn) {
        setDisplayLanguage('en');
        return;
      }
      await handleTranslateTest('en', 'en');
      return;
    }

    if (hasVi) {
      setDisplayLanguage('vi');
      return;
    }
    await handleTranslateTest('vi', 'vi');
  };

  const handleTranslateTest = async (
    targetLang: 'en' | 'vi',
    nextDisplayMode: 'bilingual' | 'vi' | 'en' = targetLang
  ) => {
    if (!userApiKey) {
      setGenerationError('Bạn phải nhập Gemini API Key cá nhân của riêng mình trước khi dịch đề.');
      setIsGeminiKeyModalOpen(true);
      return;
    }
    const sourceContent = targetLang === 'en'
      ? generatedTests[currentTestIndex]
      : generatedEnglishTests[currentTestIndex];
    if (!sourceContent) return;
    setIsTranslating(true);
    setGenerationError(null);
    try {
        const cleanTranslatedHtml = await translateExamHtml(sourceContent, targetLang);

        if (targetLang === 'en') {
          const newEnglishTests = [...generatedEnglishTests];
          newEnglishTests[currentTestIndex] = cleanTranslatedHtml;
          setGeneratedEnglishTests(newEnglishTests);
        } else {
          const newViTests = [...generatedTests];
          newViTests[currentTestIndex] = cleanTranslatedHtml;
          setGeneratedTests(newViTests);
        }
        setDisplayLanguage(nextDisplayMode);
    } catch (error) {
        const apiErr = error as ApiRequestError;
        if (
          apiErr?.status === 401 ||
          apiErr?.code === 'USER_API_KEY_REQUIRED' ||
          apiErr?.code === 'API_KEY_INVALID' ||
          apiErr?.code === 'PERMISSION_DENIED'
        ) {
          setIsGeminiKeyModalOpen(true);
        }
        const errMsg = error instanceof Error && error.message
          ? error.message
          : (targetLang === 'en' ? "Lỗi dịch đề sang Tiếng Anh. Vui lòng thử lại." : "Lỗi dịch đề sang Tiếng Việt. Vui lòng thử lại.");
        setGenerationError(errMsg);
    } finally { setIsTranslating(false); }
  };

  const handleBackToMatrix = () => {
    setGeneratedTests([]); setGeneratedEnglishTests([]); setGeneratedAnswerKeys([]); setCurrentTestIndex(0);
    setGenerationError(null); setDisplayLanguage(examLanguage);
  };

  const handleExportAnswerKey = async () => {
    if (totalGeneratedTests === 0) return;
    try {
      const activeHtmlList = Array.from({ length: totalGeneratedTests }, (_, idx) => {
        const preferred = displayLanguage === 'en' ? generatedEnglishTests[idx] : generatedTests[idx];
        const fallback = displayLanguage === 'en' ? generatedTests[idx] : generatedEnglishTests[idx];
        return preferred || fallback || '';
      });
      await exportAnswerKeyToExcel(activeHtmlList, selectedGrade, generatedAnswerKeys, selectedSubject);
    } catch (error) {
      console.error("Lỗi xuất file đáp án:", error);
      setGenerationError("Lỗi khi xuất file Excel đáp án.");
    }
  };

  const handleShuffleCurrentTestTf = () => {
    const viHtml = generatedTests[currentTestIndex];
    const enHtml = generatedEnglishTests[currentTestIndex];
    if (!viHtml && !enHtml) return;

    const perms: number[][] = [];
    let referenceShuffledHtml = '';

    if (viHtml && enHtml) {
      const shuffledVi = shufflePart2StatementsInHtml(viHtml, undefined, perms);
      const shuffledEn = shufflePart2StatementsInHtml(enHtml, perms);
      const updatedVi = [...generatedTests];
      const updatedEn = [...generatedEnglishTests];
      updatedVi[currentTestIndex] = shuffledVi;
      updatedEn[currentTestIndex] = shuffledEn;
      setGeneratedTests(updatedVi);
      setGeneratedEnglishTests(updatedEn);
      referenceShuffledHtml = shuffledVi;
    } else if (viHtml) {
      const shuffledVi = shufflePart2StatementsInHtml(viHtml);
      const updatedVi = [...generatedTests];
      updatedVi[currentTestIndex] = shuffledVi;
      setGeneratedTests(updatedVi);
      referenceShuffledHtml = shuffledVi;
    } else if (enHtml) {
      const shuffledEn = shufflePart2StatementsInHtml(enHtml);
      const updatedEn = [...generatedEnglishTests];
      updatedEn[currentTestIndex] = shuffledEn;
      setGeneratedEnglishTests(updatedEn);
      referenceShuffledHtml = shuffledEn;
    }

    const newKey = extractAnswersFromHtml(referenceShuffledHtml);
    const updatedKeys = [...generatedAnswerKeys];
    if (updatedKeys[currentTestIndex]) {
      updatedKeys[currentTestIndex] = {
        ...updatedKeys[currentTestIndex],
        tfAnswers: newKey.tfAnswers.length > 0 ? newKey.tfAnswers : updatedKeys[currentTestIndex].tfAnswers
      };
    } else {
      updatedKeys[currentTestIndex] = newKey;
    }
    setGeneratedAnswerKeys(updatedKeys);
  };

  const handleExportToDocx = async () => {
      if (totalGeneratedTests === 0 || !selectedGrade) return;
      setIsGeneratingDocx(true);
      try {
        const viContent = generatedTests[currentTestIndex];
        const enContent = generatedEnglishTests[currentTestIndex];
        let currentTestContent = '';

        if (displayLanguage === 'bilingual' && viContent && enContent) {
          currentTestContent =
            formatTestHtmlForWord(viContent) +
            `\n<br clear="all" style="page-break-before: always; mso-break-type: page-break;" />\n` +
            formatTestHtmlForWord(enContent);
        } else {
          const rawContent = displayLanguage === 'en' ? (enContent || viContent) : (viContent || enContent);
          if (!rawContent) return;
          currentTestContent = formatTestHtmlForWord(rawContent);
        }

        const htmlString = `<!DOCTYPE html>
        <html lang="${displayLanguage === 'en' ? 'en' : 'vi'}" xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
            <meta charset="UTF-8">
            <title>${displayLanguage === 'bilingual' ? 'Đề Kiểm Tra Song Ngữ' : displayLanguage === 'en' ? 'Informatics Test' : 'Đề Kiểm Tra'}</title>
            <style>
                @page {
                    size: 21.0cm 29.7cm; /* A4 */
                    margin-top: 2.0cm;
                    margin-bottom: 2.0cm;
                    margin-left: 3.0cm;
                    margin-right: 2.0cm;
                    mso-page-orientation: portrait;
                }
                @page Section1 {
                    size: 21.0cm 29.7cm;
                    margin: 2.0cm 2.0cm 2.0cm 3.0cm; /* top right bottom left */
                    mso-header-margin: 36.0pt;
                    mso-footer-margin: 36.0pt;
                    mso-paper-source: 0;
                }
                div.Section1 {
                    page: Section1;
                    font-family: 'Times New Roman', Times, serif;
                    font-size: 13.0pt;
                    text-align: justify;
                    text-justify: inter-ideograph;
                }
                body {
                    font-family: 'Times New Roman', Times, serif;
                    mso-ascii-font-family: 'Times New Roman';
                    mso-hansi-font-family: 'Times New Roman';
                    mso-bidi-font-family: 'Times New Roman';
                    font-size: 13.0pt;
                    line-height: 125%;
                    color: #000000;
                    text-align: justify;
                    text-justify: inter-ideograph;
                }
                p.MsoNormal, li.MsoNormal, div.MsoNormal, p, div {
                    margin-top: 0pt;
                    margin-right: 0pt;
                    margin-bottom: 6.0pt;
                    margin-left: 0pt;
                    font-family: 'Times New Roman', Times, serif;
                    mso-ascii-font-family: 'Times New Roman';
                    mso-hansi-font-family: 'Times New Roman';
                    mso-bidi-font-family: 'Times New Roman';
                    font-size: 13.0pt;
                    line-height: 125%;
                    text-align: justify;
                    text-justify: inter-ideograph;
                    color: #000000;
                }
                span, b, strong, u, i, em {
                    font-family: 'Times New Roman', Times, serif;
                    mso-ascii-font-family: 'Times New Roman';
                    mso-hansi-font-family: 'Times New Roman';
                    mso-bidi-font-family: 'Times New Roman';
                    font-size: 13.0pt;
                }
                b, strong { font-weight: bold; }
                u { text-decoration: underline; }
                i, em { font-style: italic; }
                h3 {
                    font-family: 'Times New Roman', Times, serif;
                    font-size: 13.0pt;
                    font-weight: bold;
                    text-align: center;
                    margin-top: 0pt;
                    margin-bottom: 6.0pt;
                }
                h4 {
                    font-family: 'Times New Roman', Times, serif;
                    font-size: 13.0pt;
                    font-weight: bold;
                    margin-top: 6.0pt;
                    margin-bottom: 6.0pt;
                    text-align: justify;
                    text-justify: inter-ideograph;
                }
                table.science-table, table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 8pt auto;
                    font-family: 'Times New Roman', Times, serif;
                    font-size: 13.0pt;
                }
                table.science-table th, table.science-table td, table th, table td {
                    border: 1px solid #000000;
                    padding: 6px 10px;
                    text-align: center;
                    font-family: 'Times New Roman', Times, serif;
                    font-size: 13.0pt;
                }
                table.science-table th, table th {
                    background-color: #ffffff;
                    font-weight: bold;
                }
                table.code-comparison-table td {
                    text-align: left;
                    vertical-align: top;
                    line-height: 1.35;
                }
                .chemical-structure-container {
                    text-align: center;
                    margin: 12px 0;
                }
                pre {
                    background-color: #f8fafc;
                    border: 1px solid #cbd5e1;
                    padding: 8px 12px;
                    margin: 8px 0;
                    font-family: 'Consolas', 'Courier New', monospace;
                    font-size: 11.0pt;
                    line-height: 1.4;
                    white-space: pre-wrap;
                }
                code {
                    font-family: 'Consolas', 'Courier New', monospace;
                    font-size: 11.0pt;
                }
                svg {
                    max-width: 100%;
                    height: auto;
                    display: block;
                    margin: 12px auto;
                }
            </style>
        </head>
        <body>
            <div class="Section1">
                ${currentTestContent}
            </div>
        </body>
        </html>`;

        // 1 inch = 1440 twips = 2.54 cm
        // 2 cm = 1134 twips
        // 3 cm = 1701 twips
        const blob = await asBlob(htmlString, {
          orientation: 'portrait',
          margins: {
            top: 1134,    // 2.0 cm
            bottom: 1134, // 2.0 cm
            left: 1701,   // 3.0 cm
            right: 1134   // 2.0 cm
          }
        });
        const gradeStr = Array.isArray(selectedGrade) ? selectedGrade.join('_') : selectedGrade;
        let subjectPrefix = 'TinHoc';
        if (selectedSubject === 'Hóa học') subjectPrefix = 'HoaHoc';
        else if (selectedSubject === 'Toán học') subjectPrefix = 'ToanHoc';
        else if (selectedSubject === 'Vật lí') subjectPrefix = 'VatLi';
        else if (selectedSubject === 'Sinh học') subjectPrefix = 'SinhHoc';
        const langSuffix = displayLanguage === 'bilingual' ? '_SongNgu' : displayLanguage === 'en' ? '_EN' : '';
        saveAs(blob as Blob, `De_Kiem_Tra_${subjectPrefix}_${gradeStr}_De_${currentTestIndex + 1}${langSuffix}.docx`);
      } catch (error) {
        console.error("Error creating DOCX:", error);
        setGenerationError("Lỗi tạo DOCX.");
      }
      finally { setIsGeneratingDocx(false); }
  };
  
  if (!hasEnteredApp) {
    return (
      <LoginScreen
        onApiKeyVerified={handleApiKeyVerified}
        onContinueBrowseOnly={() => {
          setHasEnteredApp(true);
          setEntryNotice(null);
        }}
        noticeMessage={entryNotice}
      />
    );
  }

  const maskedKey = userApiKey ? maskApiKeyDisplay(userApiKey) : null;

  const renderApiKeyBar = () => (
    <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 shadow-2xs sticky top-0 z-30">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
          <KeyRound className={`w-4 h-4 shrink-0 ${maskedKey ? 'text-emerald-600' : 'text-amber-600'}`} />
          {maskedKey ? (
            <span>
              Đang dùng <strong>Gemini API Key cá nhân</strong>:{' '}
              <span className="font-mono text-emerald-700 font-semibold">{maskedKey}</span>
            </span>
          ) : (
            <span className="text-amber-800 font-medium">
              Chưa nhập Gemini API Key cá nhân — cần nhập Key riêng của bạn mới có thể tạo đề
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsGeminiKeyModalOpen(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              maskedKey
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-2xs'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{maskedKey ? 'Đổi Gemini API Key' : 'Nhập Gemini API Key'}</span>
          </button>

          <button
            type="button"
            onClick={handleExitAndClearKey}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{maskedKey ? 'Xóa Key & Thoát' : 'Màn hình nhập Key'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  const renderKeyModal = () =>
    isGeminiKeyModalOpen ? (
      <GeminiKeyModal
        currentMaskedKey={maskedKey}
        onSaveKey={(newKey, apiMode = 'standard', apiModel, apiVersion) => {
          setUserApiKey(newKey);
          setUserApiMode(apiMode);
          setUserApiModel(apiModel);
          setUserApiVersion(apiVersion);
          setGenerationError(null);
        }}
        onClearKey={() => {
          setUserApiKey(null);
          setUserApiMode('standard');
          setUserApiModel(undefined);
          setUserApiVersion(undefined);
        }}
        onClose={() => setIsGeminiKeyModalOpen(false)}
      />
    ) : null;

  if (totalGeneratedTests > 0) {
    const viContent = generatedTests[currentTestIndex];
    const enContent = generatedEnglishTests[currentTestIndex];
    const currentTestContent =
      displayLanguage === 'bilingual' && viContent && enContent
        ? `${viContent}<hr style="border: 0; border-top: 2px dashed #94a3b8; margin: 32px 0;" />${enContent}`
        : displayLanguage === 'en'
          ? (enContent || viContent)
          : (viContent || enContent);
    return (
      <div className="min-h-screen bg-gray-100">
        {renderApiKeyBar()}
        {renderKeyModal()}
        <div className="p-4 sm:p-6 lg:p-8">
        <style>{`
            .test-content-render {
              font-family: 'Times New Roman', Times, serif;
              font-size: 13pt;
              line-height: 1.5;
              color: #000000;
              text-align: justify;
            }
            .test-content-render b, .test-content-render strong { font-weight: bold; }
            .test-content-render u { text-decoration: underline; }
            .test-content-render i, .test-content-render em { font-style: italic; }
            .test-content-render h3 {
              font-size: 14pt;
              font-weight: bold;
              text-align: center;
              margin-bottom: 16px;
            }
            .test-content-render h4 {
              font-size: 13pt;
              font-weight: bold;
              margin-top: 14px;
              margin-bottom: 10px;
              text-align: justify;
            }
            .test-content-render div, .test-content-render p {
              font-size: 13pt;
              line-height: 1.5;
              margin-bottom: 10px;
              text-align: justify;
            }
            .test-content-render svg {
              max-width: 100%;
              height: auto;
              display: block;
              margin: 12px auto;
              background-color: #ffffff;
              border-radius: 6px;
            }
            .test-content-render .chemical-structure-container {
              display: flex;
              justify-content: center;
              align-items: center;
              margin: 12px 0;
              text-align: center;
            }
            .test-content-render table.code-comparison-table {
              width: 100%;
              border-collapse: collapse;
              border: 1px solid #000000;
              margin: 10px 0;
              font-family: 'Times New Roman', Times, serif;
              font-size: 13pt;
            }
            .test-content-render table.code-comparison-table th {
              width: 50%;
              border: 1px solid #000000;
              padding: 6px 10px;
              text-align: center;
              font-weight: bold;
              background-color: #ffffff;
            }
            .test-content-render table.code-comparison-table td {
              width: 50%;
              border: 1px solid #000000;
              padding: 8px 12px;
              text-align: left;
              vertical-align: top;
              line-height: 1.4;
            }
        `}</style>
        <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6">
          <header className="mb-6 flex flex-col gap-4">
             <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-blue-800">Đề kiểm tra tham khảo</h1>
                <button onClick={handleBackToMatrix} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-xs transition-all">Quay lại Ma trận</button>
            </div>
            <div className="flex space-x-2 overflow-x-auto border-b pb-2">
                {Array.from({ length: totalGeneratedTests }).map((_, index) => (
                    <button key={index} onClick={() => {
                        setCurrentTestIndex(index);
                        if (displayLanguage === 'en' && !generatedEnglishTests[index] && generatedTests[index]) {
                          setDisplayLanguage('vi');
                        } else if (displayLanguage === 'vi' && !generatedTests[index] && generatedEnglishTests[index]) {
                          setDisplayLanguage('en');
                        }
                      }}
                        className={`px-4 py-2 rounded-t-lg font-semibold ${currentTestIndex === index ? 'bg-blue-100 text-blue-800 border-b-2 border-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>
                        Đề {index + 1}
                    </button>
                ))}
            </div>
            {generationError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
                {generationError}
              </div>
            )}
            <div className="flex justify-end gap-3 flex-wrap">
              <button 
                onClick={handleShuffleCurrentTestTf} 
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs sm:text-sm shadow-xs transition-all flex items-center space-x-1.5"
                title="Xáo trộn ngẫu nhiên thứ tự các ý a, b, c, d của từng câu Phần II để liên tục đổi mới đáp án Đúng/Sai"
              >
                <Shuffle className="w-4 h-4" />
                <span>Đảo đáp án Phần II</span>
              </button>
              <button onClick={handleExportAnswerKey} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs sm:text-sm shadow-xs transition-all flex items-center space-x-1.5">
                <span>Tải Đáp án (Excel)</span>
              </button>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-300">
                <button
                  onClick={() => handleSelectDisplayLanguage('bilingual')}
                  disabled={isTranslating}
                  className={`px-3 py-1.5 rounded-md font-semibold text-xs sm:text-sm transition-all ${
                    displayLanguage === 'bilingual'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {isTranslating ? 'Đang dịch...' : 'Song ngữ (Việt - Anh)'}
                </button>
                <button
                  onClick={() => handleSelectDisplayLanguage('vi')}
                  disabled={isTranslating}
                  className={`px-3 py-1.5 rounded-md font-semibold text-xs sm:text-sm transition-all ${
                    displayLanguage === 'vi'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Tiếng Việt
                </button>
                <button
                  onClick={() => handleSelectDisplayLanguage('en')}
                  disabled={isTranslating}
                  className={`px-3 py-1.5 rounded-md font-semibold text-xs sm:text-sm transition-all ${
                    displayLanguage === 'en'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Tiếng Anh
                </button>
              </div>
              <button onClick={handleExportToDocx} className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold text-xs sm:text-sm shadow-xs transition-all">
                {isGeneratingDocx ? 'Đang tạo...' : 'Tải DOCX'}
              </button>
            </div>
          </header>
          <main className="printable-content bg-white p-10 border shadow-sm select-all">
             <MathRenderer html={currentTestContent || ""} className="test-content-render" />
          </main>
          <p className="mt-4 text-sm text-gray-500 italic text-center">* Mẹo: Bạn có thể Bôi đen toàn bộ nội dung đề thi trên và Paste vào Microsoft Word. Định dạng sẽ được giữ nguyên.</p>
        </div>
        </div>
      </div>
    );
  }

  if (!matrixData || !matrixTotals || !scoreConfig || !selectedGrade) {
    return (
      <div className="min-h-screen bg-gray-100">
        {renderApiKeyBar()}
        {renderKeyModal()}
        <SelectionScreen onGenerate={handleGenerateMatrix} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {renderApiKeyBar()}
      {renderKeyModal()}
      <div className="p-4 sm:p-6 lg:p-8">

      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow-lg p-6">
        <header className="flex flex-col sm:flex-row justify-between items-center mb-6 pb-4 border-b gap-4">
          <div className="text-left">
            <h1 className="text-2xl font-bold text-blue-800">
              {`MA TRẬN ĐỀ KIỂM TRA SONG NGỮ MÔN ${selectedSubject.toUpperCase()} LỚP ${selectedGrade}`}
            </h1>
            <p className="text-sm text-gray-600">Định hướng Đánh giá Năng lực • Bộ GD&ĐT (2025)</p>
          </div>
        </header>
        <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
           <button onClick={handleBackToSelection} className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium">Quay lại</button>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg border">
                  <span className="text-sm font-semibold px-2">Ngôn ngữ đề:</span>
                  <select
                    value={examLanguage}
                    onChange={(e) => setExamLanguage(e.target.value as 'bilingual' | 'vi' | 'en')}
                    className="bg-white border rounded p-1 text-sm font-medium"
                  >
                    <option value="bilingual">Song ngữ (Việt - Anh)</option>
                    <option value="en">Tiếng Anh</option>
                    <option value="vi">Tiếng Việt</option>
                  </select>
              </div>
              <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg border">
                  <span className="text-sm font-semibold px-2">Số lượng đề:</span>
                  <select value={numberOfTestsToGenerate} onChange={(e) => setNumberOfTestsToGenerate(Number(e.target.value))} className="bg-white border rounded p-1">
                      {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
              </div>
              <button onClick={handleGenerateTest} disabled={isGeneratingTest} className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-bold">
                {isGeneratingTest
                  ? (generationProgress || `Đang tạo ${numberOfTestsToGenerate} đề...`)
                  : examLanguage === 'bilingual'
                    ? 'Tạo Đề Song Ngữ'
                    : examLanguage === 'en'
                      ? 'Tạo Đề Tiếng Anh'
                      : 'Tạo Đề Tiếng Việt'}
              </button>
              <button onClick={handleExportSpecification} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs sm:text-sm shadow-xs transition-all flex items-center space-x-1">
                <span>Tải Bản đặc tả (Excel)</span>
              </button>
              <button onClick={handleExportToExcel} className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold text-xs sm:text-sm shadow-xs transition-all flex items-center space-x-1">
                <span>Tải Ma trận (Excel)</span>
              </button>
            </div>
        </div>
        {generationError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {generationError}
          </div>
        )}
        <main>
          <ExamMatrixTable data={matrixData} totals={matrixTotals} scoreConfig={scoreConfig} onCellChange={handleMatrixCellChange} />
        </main>
      </div>
      </div>
    </div>
  );
};

export default App;
