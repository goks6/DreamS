import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  FlatList,
  Platform,
  Dimensions,
} from 'react-native';
import { getDatabase, ref, get, set } from 'firebase/database';
import { app } from '../../firebase';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

const db = getDatabase(app);

// Get grade stage info
const getGradeStage = (grade: string) => {
  const gradeNum = parseInt(grade);
  if (gradeNum <= 2) return 'प्राथमिक स्तर';
  if (gradeNum <= 4) return 'तयारी स्तर';
  if (gradeNum <= 8) return 'मध्यम स्तर';
  return '';
};

// Grade-wise subjects according to Maharashtra education system
const gradeWiseSubjects: Record<string, string[]> = {
  '1': ['मराठी', 'गणित', 'English', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '2': ['मराठी', 'गणित', 'English', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '3': ['मराठी', 'इंग्रजी', 'गणित', 'पर्यावरण अध्ययन (EVS)', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '4': ['मराठी', 'इंग्रजी', 'गणित', 'पर्यावरण अध्ययन (EVS)', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '5': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'परिसर अभ्यास', 'कला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
  '6': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'परिसर अभ्यास', 'कला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
  '7': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'विज्ञान व तंत्रज्ञान', 'सामाजिक विज्ञान', 'चित्रकला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
  '8': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'विज्ञान व तंत्रज्ञान', 'सामाजिक विज्ञान', 'चित्रकला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
};

// Expanded descriptive notes for all subjects
const descriptiveNotesData: Record<string, string[]> = {
  'मराठी': [
    'ओघवत्या भाषेत व्यक्त होतो',
    'आपले विचार, अनुभव, भावना स्पष्ट शब्दात मांडतो',
    'मराठी अक्षरे स्वच्छपणे लिहितो',
    'वाचनात स्वारस्य दाखवतो',
    'कथा-कविता समजून सांगतो',
    'व्याकरणाचे नियम समजतो',
    'शुद्ध उच्चार करतो',
    'वेगवेगळ्या प्रकारच्या वाक्यांचा वापर करतो',
    'सुंदर हस्ताक्षरात लिहितो',
    'भाषेच्या कलागुणांचा आस्वाद घेतो',
  ],
  'इंग्रजी': [
    'Reads English text fluently',
    'Writes letters and words correctly',
    'Solves written activities with confidence',
    'Copies letters and words accurately',
    'Shows interest in English stories',
    'Understands basic grammar rules',
    'Pronounces words clearly',
    'Uses simple sentences effectively',
    'Recognizes sight words easily',
    'Participates actively in English activities',
  ],
  'English': [
    'Recognizes English alphabets',
    'Writes capital and small letters',
    'Identifies common objects in English',
    'Follows simple English instructions',
    'Shows interest in English rhymes',
    'Copies English words neatly',
    'Understands basic English vocabulary',
    'Participates in English activities',
    'Recognizes English numbers',
    'Enjoys English picture books',
  ],
  'हिंदी': [
    'हिंदी अक्षरे ओळखतो',
    'सरल हिंदी शब्द वाचतो',
    'हिंदी अक्षरे स्वच्छपणे लिहितो',
    'हिंदी कविता म्हणतो',
    'हिंदी संख्या ओळखतो',
    'सरल हिंदी वाक्य समजतो',
    'हिंदी गोष्टींमध्ये रस दाखवतो',
    'हिंदी उच्चार योग्य करतो',
    'हिंदी श्रुतलेख चांगले लिहितो',
    'हिंदी भाषेत सहभाग घेतो',
  ],
  'गणित': [
    'लहान संख्या ओळखतो',
    'संख्यारेषेवरील अंकाची किंमत सांगतो',
    'गणितीय प्रक्रिया योग्यपणे करतो',
    'आकारे ओळखतो आणि काढतो',
    'मोजणी अचूकपणे करतो',
    'सामान्य गुणाकार तक्ता म्हणतो',
    'शाब्दिक उदाहरणे सोडवितो',
    'मापन आणि तोलनाची कल्पना समजतो',
    'पैशाची गणती करतो',
    'वेळेची ओळख करतो',
  ],
  'पर्यावरण अध्ययन (EVS)': [
    'आपल्या सभोवतालच्या वातावरणाची ओळख',
    'प्राणी आणि वनस्पतींची नावे सांगतो',
    'स्वच्छतेचे महत्त्व समजतो',
    'कुटुंब आणि नातेसंबंध ओळखतो',
    'ऋतूंचे बदल समजतो',
    'आरोग्य आणि स्वच्छतेची सवय',
    'सामाजिक नियमांचे पालन करतो',
    'पर्यावरणाची काळजी घेतो',
    'सुरक्षेचे नियम पाळतो',
    'सहकार्याची भावना दाखवतो',
  ],
  'परिसर अभ्यास': [
    'आपल्या परिसरातील गोष्टी ओळखतो',
    'नैसर्गिक घटकांची माहिती देतो',
    'सामाजिक नियमांचे पालन करतो',
    'पर्यावरणाची काळजी घेतो',
    'इतिहासाच्या गोष्टींमध्ये रस दाखवतो',
    'भूगोलाच्या संकल्पना समजतो',
    'वैज्ञानिक दृष्टिकोन दाखवतो',
    'नागरी कर्तव्ये समजतो',
    'स्वच्छतेची सवय लावली आहे',
    'सहकार्याची भावना दाखवतो',
  ],
  'विज्ञान व तंत्रज्ञान': [
    'वैज्ञानिक पद्धतीने विचार करतो',
    'प्रयोगांमध्ये सक्रिय सहभाग घेतो',
    'निरीक्षण शक्ती चांगली आहे',
    'तंत्रज्ञानाचा योग्य वापर करतो',
    'कारण-परिणाम समजून घेतो',
    'नवीन शोधांमध्ये रस दाखवतो',
    'वैज्ञानिक तत्त्वे समजतो',
    'पर्यावरण संरक्षणाची जाणीव',
    'तार्किक विचार करतो',
    'शास्त्रीय ज्ञानाचा वापर करतो',
  ],
  'सामाजिक विज्ञान': [
    'इतिहासाच्या महत्वाच्या घटना समजतो',
    'भूगोलाची मूलभूत संकल्पना स्पष्ट',
    'नागरिकशास्त्राचे नियम पाळतो',
    'सामाजिक समस्यांची जाणीव',
    'लोकशाहीच्या मूल्यांचा आदर',
    'राष्ट्रीय एकतेची भावना',
    'सामाजिक न्यायाची समज',
    'सांस्कृतिक वारशाचा आदर',
    'आर्थिक संकल्पना समजतो',
    'जागतिकीकरणाची ओळख',
  ],
  'चित्रकला': [
    'रंगभरणीत चातुर्य दाखवतो',
    'सुंदर चित्रे काढतो',
    'कलाकृतींची प्रशंसा करतो',
    'हस्तकलेत नवनवीनता आणतो',
    'रंगांचा योग्य वापर करतो',
    'कल्पकतेने काम करतो',
    'कलाकृती नीटनेटकेपणे पूर्ण करतो',
    'वेगवेगळ्या माध्यमांचा वापर करतो',
    'सजावटीच्या कामात रुची दाखवतो',
    'कलात्मक अभिव्यक्ती दर्शवितो',
  ],
  'कला': [
    'रंगभरणीत चातुर्य दाखवतो',
    'सुंदर चित्रे काढतो',
    'कलाकृतींची प्रशंसा करतो',
    'हस्तकलेत नवनवीनता आणतो',
    'रंगांचा योग्य वापर करतो',
    'कल्पकतेने काम करतो',
    'कलाकृती नीटनेटकेपणे पूर्ण करतो',
    'वेगवेगळ्या माध्यमांचा वापर करतो',
    'सजावटीच्या कामात रुची दाखवतो',
    'कलात्मक अभिव्यक्ती दर्शवितो',
  ],
  'कार्यानुभव': [
    'व्यावहारिक कामांमध्ये सक्रिय',
    'हाताने काम करण्यात कुशल',
    'दैनंदिन कामांमध्ये मदत करतो',
    'साधनांचा योग्य वापर करतो',
    'कामाचे नियोजन करतो',
    'स्वयंपूर्णतेची भावना',
    'कौशल्य विकसित करतो',
    'टीम वर्कमध्ये सहभाग',
    'जबाबदारीने काम करतो',
    'सृजनशील कामांमध्ये रस',
  ],
  'क्रीडा/शारीरिक शिक्षण': [
    'शारीरिक तंदुरुस्ती चांगली',
    'खेळाच्या नियमांचे पालन करतो',
    'संघभावनेने खेळतो',
    'योगासने करण्यात कुशल',
    'स्पर्धेत सहभाग घेतो',
    'शिस्तीने व्यायाम करतो',
    'नेतृत्व गुण दाखवतो',
    'खेळाळूवृत्ती दाखवितो',
    'शारीरिक हालचालींमध्ये दक्षता',
    'सामूहिक खेळांमध्ये सक्रिय',
  ],
  'शारीरिक व आरोग्य शिक्षण': [
    'शारीरिक तंदुरुस्ती चांगली',
    'आरोग्याच्या नियमांचे पालन',
    'योगासने नियमितपणे करतो',
    'खेळांमध्ये सक्रिय सहभाग',
    'स्वच्छतेची सवय लावली',
    'संतुलित आहाराची समज',
    'व्यायामाचे महत्त्व समजतो',
    'मानसिक आरोग्याची काळजी',
    'सुरक्षिततेचे नियम पाळतो',
    'निरोगी जीवनशैली अवलंबतो',
  ],
};

export default function DescriptiveNotes() {
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [subjectModalVisible, setSubjectModalVisible] = useState(false);
  const [currentSubject, setCurrentSubject] = useState('');
  const [studentNotes, setStudentNotes] = useState<Record<string, any>>({});
  const [customNote, setCustomNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedNotes, setSelectedNotes] = useState<string[]>([]);
  const [selectedGrade, setSelectedGrade] = useState('');
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Get subjects for selected student's grade
  const getSubjectsForStudent = (student: any) => {
    const grade = student.currentClass || '';
    return gradeWiseSubjects[grade] || [];
  };

  // Fetch students from general register
  const fetchStudents = async () => {
    try {
      setLoading(true);
      const registerSnapshot = await get(ref(db, 'general-register'));
      const registerData = registerSnapshot.exists() ? registerSnapshot.val() : {};

      const notesSnapshot = await get(ref(db, 'descriptive-notes'));
      const notesData = notesSnapshot.exists() ? notesSnapshot.val() : {};

      const studentList = Object.entries(registerData).map(([id, student]: [string, any]) => ({
        id,
        fullName: student.fullName || '',
        rollNo: student.rollNo || '',
        currentClass: student.currentClass || '',
        division: student.division || '',
        hasNotes: !!notesData[id],
      }));

      studentList.sort((a, b) => {
        const aGrade = parseInt(a.currentClass) || 999;
        const bGrade = parseInt(b.currentClass) || 999;
        if (aGrade !== bGrade) return aGrade - bGrade;

        const aRoll = parseInt(a.rollNo) || 999;
        const bRoll = parseInt(b.rollNo) || 999;
        return aRoll - bRoll;
      });

      setStudents(studentList);
      setStudentNotes(notesData);
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('त्रुटी', 'डेटा लोड करताना त्रुटी झाली');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // Select student
  const selectStudent = (student: any) => {
    setSelectedStudent(student);
    setModalVisible(true);
  };

  // Open subject modal
  const openSubjectModal = (subject: string) => {
    setCurrentSubject(subject);
    setCustomNote('');
    setSelectedNotes([]);

    if (selectedStudent && studentNotes[selectedStudent.id]?.[subject]) {
      const existingNotes = studentNotes[selectedStudent.id][subject];
      if (Array.isArray(existingNotes)) {
        setSelectedNotes(existingNotes);
      } else {
        setSelectedNotes([existingNotes]);
      }
    }

    setSubjectModalVisible(true);
  };

  // Toggle predefined note selection
  const toggleNoteSelection = (noteText: string) => {
    setSelectedNotes(prev => {
      const isSelected = prev.includes(noteText);
      if (isSelected) {
        return prev.filter(note => note !== noteText);
      } else {
        return [...prev, noteText];
      }
    });
  };

  // Add custom note to selection
  const addCustomNote = () => {
    if (customNote.trim() && !selectedNotes.includes(customNote.trim())) {
      setSelectedNotes(prev => [...prev, customNote.trim()]);
      setCustomNote('');
    }
  };

  // Remove note from selection
  const removeSelectedNote = (noteToRemove: string) => {
    setSelectedNotes(prev => prev.filter(note => note !== noteToRemove));
  };

  // Save all selected notes for subject
  const saveAllNotes = async () => {
    if (!selectedStudent || !currentSubject || selectedNotes.length === 0) {
      Alert.alert('त्रुटी', 'कृपया किमान एक नोंद निवडा');
      return;
    }

    try {
      const studentId = selectedStudent.id;
      await set(ref(db, `descriptive-notes/${studentId}/${currentSubject}`), selectedNotes);
      await set(ref(db, `descriptive-notes/${studentId}/lastUpdated`), new Date().toISOString());

      setStudentNotes(prev => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          [currentSubject]: selectedNotes,
          lastUpdated: new Date().toISOString(),
        },
      }));

      Alert.alert('सेव्ह झाले!', `${currentSubject} विषयाच्या ${selectedNotes.length} नोंदी सेव्ह झाल्या`);
      setSubjectModalVisible(false);
      setCurrentSubject('');
      setSelectedNotes([]);
      setCustomNote('');
    } catch (error) {
      console.error('Error saving notes:', error);
      Alert.alert('त्रुटी', 'नोंदी सेव्ह करताना त्रुटी झाली');
    }
  };

  // Generate PDF for individual student
  const generateStudentPDF = async (student: any) => {
    if (isGeneratingPDF) {
      Alert.alert('कृपया वाट पहा', 'PDF तयार होत आहे...');
      return;
    }

    try {
      setIsGeneratingPDF(true);
      const studentNoteData = studentNotes[student.id] || {};
      const subjects = getSubjectsForStudent(student);
      const currentDate = new Date().toLocaleDateString('hi-IN');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>वर्णनात्मक नोंदी - ${student.fullName}</title>
          <style>
            body {
              font-family: 'Noto Sans Devanagari', Arial, sans-serif;
              margin: 20px;
              line-height: 1.6;
              color: #333;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #2e7d32;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .school-name {
              font-size: 24px;
              font-weight: bold;
              color: #1976d2;
              margin-bottom: 10px;
            }
            .report-title {
              font-size: 20px;
              color: #2e7d32;
              margin-bottom: 15px;
            }
            .student-info {
              background-color: #f5f5f5;
              padding: 15px;
              border-radius: 8px;
              margin-bottom: 20px;
              border-left: 4px solid #4caf50;
            }
            .student-details {
              display: flex;
              justify-content: space-between;
              flex-wrap: wrap;
            }
            .detail-item {
              margin: 5px 0;
              font-weight: bold;
            }
            .subjects-container {
              margin-top: 20px;
            }
            .subject-section {
              margin-bottom: 25px;
              border: 1px solid #ddd;
              border-radius: 8px;
              overflow: hidden;
            }
            .subject-header {
              background-color: #2e7d32;
              color: white;
              padding: 12px 15px;
              font-size: 16px;
              font-weight: bold;
            }
            .subject-content {
              padding: 15px;
              background-color: #fff;
            }
            .notes-list {
              list-style: none;
              padding: 0;
              margin: 0;
            }
            .note-item {
              background-color: #f8f9fa;
              margin: 8px 0;
              padding: 10px;
              border-radius: 5px;
              border-left: 3px solid #4caf50;
              position: relative;
              padding-left: 40px;
            }
            .note-item:before {
              content: "✓";
              position: absolute;
              left: 15px;
              color: #4caf50;
              font-weight: bold;
            }
            .no-notes {
              color: #666;
              font-style: italic;
              text-align: center;
              padding: 20px;
              background-color: #f9f9f9;
            }
            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #eee;
              text-align: center;
              color: #666;
              font-size: 12px;
            }
            .signature-section {
              margin-top: 40px;
              display: flex;
              justify-content: space-between;
            }
            .signature-box {
              text-align: center;
              width: 200px;
            }
            .signature-line {
              border-top: 1px solid #333;
              margin-top: 40px;
              padding-top: 5px;
            }
            .grade-stage {
              background-color: #e3f2fd;
              color: #1976d2;
              padding: 5px 10px;
              border-radius: 15px;
              font-size: 12px;
              font-weight: bold;
              display: inline-block;
            }
            @media print {
              body { margin: 0; }
              .page-break { page-break-before: always; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="school-name">आपले शाळेचे नाव इथे लिहा</div>
            <div class="report-title">📋 वर्णनात्मक नोंदी अहवाल</div>
            <div style="font-size: 14px; color: #666;">शैक्षणिक वर्ष: ${new Date().getFullYear()}-${new Date().getFullYear() + 1}</div>
          </div>

          <div class="student-info">
            <div class="student-details">
              <div class="detail-item">📝 विद्यार्थ्याचे नाव: ${student.fullName}</div>
              <div class="detail-item">📋 अनुक्रमांक: ${student.rollNo || '-'}</div>
              <div class="detail-item">🎓 इयत्ता: ${student.currentClass} वी - ${student.division}</div>
              <div class="detail-item">📅 दिनांक: ${currentDate}</div>
            </div>
            <div style="margin-top: 10px;">
              <span class="grade-stage">${getGradeStage(student.currentClass)}</span>
            </div>
          </div>

          <div class="subjects-container">
            ${subjects
              .map(subject => {
                const notes = studentNoteData[subject];
                return `
                <div class="subject-section">
                  <div class="subject-header">📚 ${subject}</div>
                  <div class="subject-content">
                    ${
                      notes && notes.length > 0
                        ? `
                      <ul class="notes-list">
                        ${
                          Array.isArray(notes)
                            ? notes.map(note => `<li class="note-item">${note}</li>`).join('')
                            : `<li class="note-item">${notes}</li>`
                        }
                      </ul>
                    `
                        : `
                      <div class="no-notes">या विषयासाठी अद्याप नोंदी केलेल्या नाहीत</div>
                    `
                    }
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>

          <div class="signature-section">
            <div class="signature-box">
              <div class="signature-line">वर्गशिक्षक स्वाक्षरी</div>
            </div>
            <div class="signature-box">
              <div class="signature-line">मुख्याध्यापक स्वाक्षरी</div>
            </div>
          </div>

          <div class="footer">
            <p>💡 ही नोंदी विद्यार्थ्याच्या शैक्षणिक प्रगतीचे मूल्यमापन दर्शवतात</p>
            <p>Generated on: ${new Date().toLocaleString('hi-IN')}</p>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      const fileName = `${student.fullName.replace(/\s+/g, '_')}_वर्णनात्मक_नोंदी_${new Date().getFullYear()}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.moveAsync({
        from: uri,
        to: fileUri,
      });

      await new Promise(resolve => setTimeout(resolve, 500));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          dialogTitle: `${student.fullName} च्या वर्णनात्मक नोंदी`,
          mimeType: 'application/pdf',
        });
      } else {
        if (Platform.OS === 'web') {
          const link = document.createElement('a');
          link.href = fileUri;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        Alert.alert('PDF तयार झाली!', `PDF फाइल तयार झाली आहे: ${fileName}`);
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      Alert.alert('त्रुटी', 'PDF तयार करताना त्रुटी झाली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Generate PDF for all students with notes
  const generateAllStudentsPDF = async () => {
    if (isGeneratingPDF) {
      Alert.alert('कृपया वाट पहा', 'PDF तयार होत आहे...');
      return;
    }

    try {
      setIsGeneratingPDF(true);
      const studentsWithNotes = students.filter(student => student.hasNotes);

      if (studentsWithNotes.length === 0) {
        Alert.alert('माहिती', 'नोंदी असलेले विद्यार्थी सापडले नाहीत');
        return;
      }

      const currentDate = new Date().toLocaleDateString('hi-IN');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>सर्व विद्यार्थ्यांच्या वर्णनात्मक नोंदी</title>
          <style>
            body {
              font-family: 'Noto Sans Devanagari', Arial, sans-serif;
              margin: 20px;
              line-height: 1.6;
              color: #333;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #2e7d32;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .school-name {
              font-size: 24px;
              font-weight: bold;
              color: #1976d2;
              margin-bottom: 10px;
            }
            .report-title {
              font-size: 20px;
              color: #2e7d32;
              margin-bottom: 15px;
            }
            .student-section {
              margin-bottom: 40px;
              border: 2px solid #ddd;
              border-radius: 10px;
              overflow: hidden;
              page-break-inside: avoid;
            }
            .student-header {
              background-color: #1976d2;
              color: white;
              padding: 15px;
              font-size: 18px;
              font-weight: bold;
            }
            .student-info {
              background-color: #f5f5f5;
              padding: 15px;
              border-bottom: 1px solid #ddd;
            }
            .subject-section {
              margin: 15px;
              border: 1px solid #ddd;
              border-radius: 8px;
              overflow: hidden;
            }
            .subject-header {
              background-color: #2e7d32;
              color: white;
              padding: 10px 15px;
              font-size: 14px;
              font-weight: bold;
            }
            .subject-content {
              padding: 10px 15px;
              background-color: #fff;
            }
            .notes-list {
              list-style: none;
              padding: 0;
              margin: 0;
            }
            .note-item {
              background-color: #f8f9fa;
              margin: 5px 0;
              padding: 8px;
              border-radius: 4px;
              border-left: 3px solid #4caf50;
              font-size: 12px;
              position: relative;
              padding-left: 30px;
            }
            .note-item:before {
              content: "✓";
              position: absolute;
              left: 10px;
              color: #4caf50;
              font-weight: bold;
            }
            .no-notes {
              color: #666;
              font-style: italic;
              text-align: center;
              padding: 10px;
              background-color: #f9f9f9;
              font-size: 12px;
            }
            .page-break {
              page-break-before: always;
            }
            .grade-stage {
              background-color: #e3f2fd;
              color: #1976d2;
              padding: 3px 8px;
              border-radius: 12px;
              font-size: 10px;
              font-weight: bold;
              display: inline-block;
            }
            @media print {
              body { margin: 0; }
              .student-section { page-break-after: always; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="school-name">आपले शाळेचे नाव इथे लिहा</div>
            <div class="report-title">📋 सर्व विद्यार्थ्यांच्या वर्णनात्मक नोंदी</div>
            <div style="font-size: 14px; color: #666;">शैक्षणिक वर्ष: ${new Date().getFullYear()}-${new Date().getFullYear() + 1}</div>
            <div style="font-size: 14px; color: #666; margin-top: 5px;">एकूण विद्यार्थी: ${studentsWithNotes.length}</div>
          </div>

          ${studentsWithNotes
            .map((student, index) => {
              const studentNoteData = studentNotes[student.id] || {};
              const subjects = getSubjectsForStudent(student);

              return `
                <div class="student-section">
                  <div class="student-header">
                    👨‍🎓 ${student.fullName} - रोल: ${student.rollNo} - इयत्ता: ${student.currentClass}${student.division}
                  </div>
                  <div class="student-info">
                    <span class="grade-stage">${getGradeStage(student.currentClass)}</span>
                  </div>

                  ${subjects
                    .map(subject => {
                      const notes = studentNoteData[subject];
                      return `
                      <div class="subject-section">
                        <div class="subject-header">📚 ${subject}</div>
                        <div class="subject-content">
                          ${
                            notes && notes.length > 0
                              ? `
                            <ul class="notes-list">
                              ${
                                Array.isArray(notes)
                                  ? notes.map(note => `<li class="note-item">${note}</li>`).join('')
                                  : `<li class="note-item">${notes}</li>`
                              }
                            </ul>
                          `
                              : `
                            <div class="no-notes">या विषयासाठी अद्याप नोंदी केलेल्या नाहीत</div>
                          `
                          }
                        </div>
                      </div>
                    `;
                    })
                    .join('')}
                </div>
                ${index < studentsWithNotes.length - 1 ? '<div class="page-break"></div>' : ''}
              `;
            })
            .join('')}

          <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 2px solid #eee; color: #666; font-size: 12px;">
            <p>Generated on: ${new Date().toLocaleString('hi-IN')}</p>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      const fileName = `सर्व_विद्यार्थी_वर्णनात्मक_नोंदी_${new Date().getFullYear()}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.moveAsync({
        from: uri,
        to: fileUri,
      });

      await new Promise(resolve => setTimeout(resolve, 500));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          dialogTitle: 'सर्व विद्यार्थ्यांच्या वर्णनात्मक नोंदी',
          mimeType: 'application/pdf',
        });
      } else {
        if (Platform.OS === 'web') {
          const link = document.createElement('a');
          link.href = fileUri;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        Alert.alert('PDF तयार झाली!', `PDF फाइल तयार झाली आहे: ${fileName}`);
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      Alert.alert('त्रुटी', 'PDF तयार करताना त्रुटी झाली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const deleteStudentNotes = async (studentId: string) => {
    Alert.alert(
      'नोंदी डिलीट करा',
      'या विद्यार्थ्याच्या सर्व नोंदी डिलीट करायच्या आहेत का?',
      [
        { text: 'नाही', style: 'cancel' },
        {
          text: 'होय',
          onPress: async () => {
            try {
              await set(ref(db, `descriptive-notes/${studentId}`), null);
              setStudentNotes(prev => {
                const updated = { ...prev };
                delete updated[studentId];
                return updated;
              });
              Alert.alert('डिलीट झाले!', 'विद्यार्थ्याच्या सर्व नोंदी डिलीट झाल्या');
              fetchStudents();
            } catch (error) {
              Alert.alert('त्रुटी', 'नोंदी डिलीट करताना त्रुटी झाली');
            }
          },
        },
      ]
    );
  };

  // Filter students by grade
  const filteredStudents = selectedGrade
    ? students.filter(student => student.currentClass === selectedGrade)
    : students;

  // Get unique grades for filter
  const availableGrades = [...new Set(students.map(s => s.currentClass))].sort((a, b) => {
    return parseInt(a) - parseInt(b);
  });

  // Render predefined note item
  const renderPredefinedNote = ({ item }: { item: string }) => {
    const isSelected = selectedNotes.includes(item);
    return (
      <TouchableOpacity
        style={[styles.noteItem, isSelected && styles.selectedNoteItem]}
        onPress={() => toggleNoteSelection(item)}
        activeOpacity={0.7}
      >
        <View style={styles.noteContent}>
          <Text style={[styles.noteText, isSelected && styles.selectedNoteText]}>{item}</Text>
          {isSelected && <Text style={styles.checkMark}>✅</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  // Render student item
  const renderStudent = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.studentItem, item.hasNotes && styles.studentWithNotes]}
      onPress={() => selectStudent(item)}
      activeOpacity={0.7}
    >
      <View style={styles.studentInfo}>
        <Text style={styles.studentName}>{item.fullName}</Text>
        <Text style={styles.studentDetails}>
          रोल: {item.rollNo || '-'} | वर्ग: {item.currentClass}-{item.division}
        </Text>
        <Text style={styles.gradeStage}>{getGradeStage(item.currentClass)}</Text>
      </View>

      <View style={styles.actionButtons}>
        {item.hasNotes && (
          <TouchableOpacity
            style={[styles.pdfButton, isGeneratingPDF && styles.disabledButton]}
            onPress={() => generateStudentPDF(item)}
            disabled={isGeneratingPDF}
            activeOpacity={0.7}
          >
            <Text style={styles.pdfButtonText}>{isGeneratingPDF ? '⏳' : '📄'} PDF</Text>
          </TouchableOpacity>
        )}

        {item.hasNotes && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteStudentNotes(item.id)}
            activeOpacity={0.7}
          >
            <Text style={styles.deleteButtonText}>🗑️</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.statusText}>{item.hasNotes ? '✅ नोंदी झाल्या' : '📝 नोंदी करा'}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>डेटा लोड होत आहे...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📋 वर्णनात्मक नोंदी</Text>

      <View style={styles.statsContainer}>
        <Text style={styles.subtitle}>
          एकूण विद्यार्थी: {students.length} | नोंदी झालेले: {students.filter(s => s.hasNotes).length}
        </Text>

        {/* PDF Generation Buttons */}
        <View style={styles.pdfActionsContainer}>
          <TouchableOpacity
            style={[
              styles.generateAllPdfButton,
              (students.filter(s => s.hasNotes).length === 0 || isGeneratingPDF) && styles.disabledButton,
            ]}
            onPress={generateAllStudentsPDF}
            disabled={students.filter(s => s.hasNotes).length === 0 || isGeneratingPDF}
            activeOpacity={0.8}
          >
            <Text style={styles.generateAllPdfButtonText}>
              {isGeneratingPDF ? '⏳ PDF तयार होत आहे...' : `📑 सर्व विद्यार्थ्यांची PDF (${students.filter(s => s.hasNotes).length})`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Grade Filter */}
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>इयत्ता निवडा:</Text>
          <View style={styles.gradeButtons}>
            <TouchableOpacity
              style={[styles.gradeButton, !selectedGrade && styles.activeGradeButton]}
              onPress={() => setSelectedGrade('')}
            >
              <Text style={[styles.gradeButtonText, !selectedGrade && styles.activeGradeButtonText]}>सर्व</Text>
            </TouchableOpacity>
            {availableGrades.map(grade => (
              <TouchableOpacity
                key={grade}
                style={[styles.gradeButton, selectedGrade === grade && styles.activeGradeButton]}
                onPress={() => setSelectedGrade(grade)}
              >
                <Text style={[styles.gradeButtonText, selectedGrade === grade && styles.activeGradeButtonText]}>
                  {grade} वी
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <FlatList
        data={filteredStudents}
        keyExtractor={item => item.id}
        renderItem={renderStudent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
      />

      {/* Student Selection Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            {selectedStudent && (
              <>
                <Text style={styles.modalTitle}>📝 {selectedStudent.fullName} च्या नोंदी</Text>

                <Text style={styles.studentSummary}>
                  रोल: {selectedStudent.rollNo || '-'} | वर्ग: {selectedStudent.currentClass}-{selectedStudent.division}
                  {'\n'}
                  {getGradeStage(selectedStudent.currentClass)}
                </Text>

                {/* Individual PDF Button */}
                <TouchableOpacity
                  style={[
                    styles.individualPdfButton,
                    (!selectedStudent.hasNotes || isGeneratingPDF) && styles.disabledButton,
                  ]}
                  onPress={() => generateStudentPDF(selectedStudent)}
                  disabled={!selectedStudent.hasNotes || isGeneratingPDF}
                  activeOpacity={0.8}
                >
                  <Text style={styles.individualPdfButtonText}>
                    {isGeneratingPDF ? '⏳ PDF तयार होत आहे...' : '📄 या विद्यार्थ्याची PDF बनवा'}
                  </Text>
                </TouchableOpacity>

                <ScrollView style={styles.subjectsContainer}>
                  {getSubjectsForStudent(selectedStudent).map(subject => (
                    <TouchableOpacity
                      key={subject}
                      style={[
                        styles.subjectItem,
                        studentNotes[selectedStudent.id]?.[subject] && styles.subjectCompleted,
                      ]}
                      onPress={() => openSubjectModal(subject)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.subjectName}>{subject}</Text>
                      <Text style={styles.subjectStatus}>
                        {studentNotes[selectedStudent.id]?.[subject] ? '✅ पूर्ण' : '📝 करा'}
                      </Text>
                      {studentNotes[selectedStudent.id]?.[subject] && (
                        <Text style={styles.savedNote} numberOfLines={3}>
                          {Array.isArray(studentNotes[selectedStudent.id][subject])
                            ? studentNotes[selectedStudent.id][subject].join(' • ')
                            : studentNotes[selectedStudent.id][subject]}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)} activeOpacity={0.8}>
                  <Text style={styles.closeButtonText}>✖️ बंद करा</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Subject Notes Modal */}
      <Modal visible={subjectModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>📚 {currentSubject} - नोंद निवडा</Text>

            <Text style={styles.sectionTitle}>सुचवलेल्या नोंदी (Multiple निवडा):</Text>
            <FlatList
              data={descriptiveNotesData[currentSubject] || []}
              keyExtractor={(item, index) => `predefined-${index}`}
              renderItem={renderPredefinedNote}
              style={styles.predefinedNotesList}
              showsVerticalScrollIndicator={false}
            />

            {/* Selected Notes Display */}
            {selectedNotes.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>निवडलेल्या नोंदी ({selectedNotes.length}):</Text>
                <ScrollView style={styles.selectedNotesContainer}>
                  {selectedNotes.map((note, index) => (
                    <View key={index} style={styles.selectedNoteDisplayItem}>
                      <Text style={styles.selectedNoteDisplayText}>{note}</Text>
                      <TouchableOpacity onPress={() => removeSelectedNote(note)} style={styles.removeNoteButton}>
                        <Text style={styles.removeNoteText}>❌</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={styles.sectionTitle}>अतिरिक्त नोंद जोडा:</Text>
            <View style={styles.customNoteContainer}>
              <TextInput
                style={styles.customNoteInput}
                value={customNote}
                onChangeText={setCustomNote}
                placeholder="इथे आपली नोंद लिहा..."
                multiline={true}
                numberOfLines={3}
                textAlignVertical="top"
              />
              <TouchableOpacity
                style={[styles.addNoteButton, !customNote.trim() && styles.disabledButton]}
                onPress={addCustomNote}
                disabled={!customNote.trim()}
                activeOpacity={0.8}
              >
                <Text style={styles.addNoteButtonText}>➕ जोडा</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.saveAllButton, selectedNotes.length === 0 && styles.disabledButton]}
                onPress={saveAllNotes}
                disabled={selectedNotes.length === 0}
                activeOpacity={0.8}
              >
                <Text style={styles.saveAllButtonText}>💾 सर्व नोंदी सेव्ह करा ({selectedNotes.length})</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setSubjectModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>✖️ रद्द करा</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 10 },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2e7d32',
    textAlign: 'center',
    marginBottom: 8,
    backgroundColor: '#e8f5e8',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4caf50',
    elevation: 3,
  },
  statsContainer: { marginBottom: 15 },
  subtitle: {
    fontSize: 14,
    color: '#1976d2',
    textAlign: 'center',
    marginBottom: 10,
    fontWeight: 'bold',
    backgroundColor: '#e3f2fd',
    padding: 8,
    borderRadius: 8,
  },
  filterContainer: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    elevation: 2,
    marginBottom: 5,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 8,
  },
  gradeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gradeButton: {
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#bdbdbd',
  },
  activeGradeButton: {
    backgroundColor: '#4caf50',
    borderColor: '#2e7d32',
  },
  gradeButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  activeGradeButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  listContainer: { paddingBottom: 20 },
  studentItem: {
    backgroundColor: '#ffffff',
    padding: 15,
    marginBottom: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#ff9800',
  },
  studentWithNotes: {
    borderLeftColor: '#4caf50',
    backgroundColor: '#f1f8e9',
  },
  studentInfo: { flex: 1 },
  actionButtons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pdfButton: {
    backgroundColor: '#ff5722',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    elevation: 2,
  },
  pdfButtonText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  pdfActionsContainer: { marginBottom: 10 },
  generateAllPdfButton: {
    backgroundColor: '#ff5722',
    padding: 12,
    borderRadius: 10,
    elevation: 3,
    alignItems: 'center',
  },
  generateAllPdfButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  individualPdfButton: {
    backgroundColor: '#ff5722',
    padding: 10,
    borderRadius: 8,
    elevation: 2,
    alignItems: 'center',
    marginBottom: 15,
  },
  individualPdfButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 4,
  },
  studentDetails: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  gradeStage: {
    fontSize: 10,
    color: '#1976d2',
    fontWeight: 'bold',
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1976d2',
    marginLeft: 10,
  },
  deleteButton: { padding: 8, marginLeft: 10 },
  deleteButtonText: { fontSize: 18 },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '95%',
    maxHeight: '90%',
    padding: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1976d2',
    textAlign: 'center',
    marginBottom: 10,
    backgroundColor: '#e3f2fd',
    padding: 10,
    borderRadius: 10,
  },
  studentSummary: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
    backgroundColor: '#f5f5f5',
    padding: 8,
    borderRadius: 8,
    lineHeight: 20,
  },
  subjectsContainer: { maxHeight: 400, marginBottom: 15 },
  subjectItem: {
    backgroundColor: '#fff3e0',
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ff9800',
  },
  subjectCompleted: {
    backgroundColor: '#e8f5e8',
    borderColor: '#4caf50',
  },
  subjectName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 5,
  },
  subjectStatus: {
    fontSize: 12,
    color: '#1976d2',
    fontWeight: 'bold',
  },
  savedNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 10,
    marginTop: 10,
  },
  predefinedNotesList: { maxHeight: 200, marginBottom: 15 },
  noteItem: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2196f3',
  },
  selectedNoteItem: {
    backgroundColor: '#c8e6c9',
    borderColor: '#4caf50',
  },
  noteContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  noteText: {
    fontSize: 14,
    color: '#1565c0',
    lineHeight: 20,
    flex: 1,
  },
  selectedNoteText: {
    color: '#2e7d32',
    fontWeight: 'bold',
  },
  checkMark: { fontSize: 16, marginLeft: 8 },
  selectedNotesContainer: {
    maxHeight: 150,
    marginBottom: 15,
    backgroundColor: '#f1f8e9',
    borderRadius: 8,
    padding: 10,
  },
  selectedNoteDisplayItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 10,
    marginBottom: 5,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#4caf50',
  },
  selectedNoteDisplayText: {
    flex: 1,
    fontSize: 13,
    color: '#2e7d32',
    lineHeight: 18,
  },
  removeNoteButton: { padding: 4, marginLeft: 8 },
  removeNoteText: { fontSize: 12 },
  customNoteContainer: { marginBottom: 15 },
  customNoteInput: {
    borderWidth: 2,
    borderColor: '#2196f3',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#f8f9fa',
    minHeight: 60,
    marginBottom: 8,
  },
  addNoteButton: {
    backgroundColor: '#ff9800',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  addNoteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalButtons: { gap: 8 },
  saveAllButton: {
    backgroundColor: '#4caf50',
    padding: 12,
    borderRadius: 10,
    elevation: 2,
  },
  saveAllButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#f44336',
    padding: 12,
    borderRadius: 10,
    elevation: 2,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  closeButton: {
    backgroundColor: '#ff9800',
    padding: 12,
    borderRadius: 10,
    elevation: 2,
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  disabledButton: { opacity: 0.5 },
});