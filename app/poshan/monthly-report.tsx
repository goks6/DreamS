import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';

interface DailyEntry {
  id: string;
  date: string;
  day: string;
  grainType: string;
  classGroup: '1to5' | '6to8';
  beneficiaries: number;
  cookedAmount: number;
  remainingStock: number;
  menuItem: string;
}

interface MonthlyData {
  grainType: string;
  totalCooked: number;
  totalBeneficiaries: number;
  avgDaily: number;
}

export default function MonthlyReport() {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [classGroup, setClassGroup] = useState<'1to5' | '6to8'>('1to5');
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const months = [
    { value: '01', label: 'जानेवारी' },
    { value: '02', label: 'फेब्रुवारी' },
    { value: '03', label: 'मार्च' },
    { value: '04', label: 'एप्रिल' },
    { value: '05', label: 'मे' },
    { value: '06', label: 'जून' },
    { value: '07', label: 'जुलै' },
    { value: '08', label: 'ऑगस्ट' },
    { value: '09', label: 'सप्टेंबर' },
    { value: '10', label: 'ऑक्टोबर' },
    { value: '11', label: 'नोव्हेंबर' },
    { value: '12', label: 'डिसेंबर' }
  ];

  const years = ['2023', '2024', '2025', '2026'];

  useEffect(() => {
    const currentDate = new Date();
    setSelectedMonth(String(currentDate.getMonth() + 1).padStart(2, '0'));
    setSelectedYear(String(currentDate.getFullYear()));
  }, []);

  const generateMonthlyReport = async () => {
    if (!selectedMonth || !selectedYear) {
      Alert.alert('त्रुटी', 'महिना आणि वर्ष निवडा');
      return;
    }

    setLoading(true);
    try {
      const startDate = `${selectedYear}-${selectedMonth}-01`;
      const endDate = `${selectedYear}-${selectedMonth}-31`;

      const q = query(
        collection(db, 'dailyEntries'),
        where('date', '>=', startDate),
        where('date', '<=', endDate),
        where('classGroup', '==', classGroup),
        orderBy('date')
      );

      const querySnapshot = await getDocs(q);
      const entries = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as DailyEntry[];

      // Group by grain type and calculate totals
      const grainData: { [key: string]: MonthlyData } = {};

      entries.forEach(entry => {
        if (!grainData[entry.grainType]) {
          grainData[entry.grainType] = {
            grainType: entry.grainType,
            totalCooked: 0,
            totalBeneficiaries: 0,
            avgDaily: 0
          };
        }

        grainData[entry.grainType].totalCooked += entry.cookedAmount;
        grainData[entry.grainType].totalBeneficiaries += entry.beneficiaries;
      });

      // Calculate averages
      const daysInMonth = new Date(parseInt(selectedYear), parseInt(selectedMonth), 0).getDate();
      Object.values(grainData).forEach(data => {
        data.avgDaily = data.totalCooked / daysInMonth;
      });

      setMonthlyData(Object.values(grainData));
      setModalVisible(false);
    } catch (error) {
      console.error('Error generating monthly report:', error);
      Alert.alert('त्रुटी', 'रिपोर्ट तयार करताना समस्या आली');
    }
    setLoading(false);
  };

  const getMonthName = (monthValue: string) => {
    const month = months.find(m => m.value === monthValue);
    return month ? month.label : monthValue;
  };

  const getTotalCooked = () => {
    return monthlyData.reduce((sum, item) => sum + item.totalCooked, 0);
  };

  const getTotalBeneficiaries = () => {
    if (monthlyData.length === 0) return 0;
    return Math.max(...monthlyData.map(item => item.totalBeneficiaries));
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>मासिक अहवाल</Text>
        <TouchableOpacity
          style={styles.generateButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.generateButtonText}>अहवाल तयार करा</Text>
        </TouchableOpacity>
      </View>

      {monthlyData.length > 0 && (
        <View style={styles.reportHeader}>
          <Text style={styles.reportTitle}>
            {getMonthName(selectedMonth)} {selectedYear} - इयत्ता {classGroup === '1to5' ? '1 ते 5' : '6 ते 8'}
          </Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryText}>
              एकूण शिजवलेले: {getTotalCooked().toFixed(2)} किलो
            </Text>
            <Text style={styles.summaryText}>
              एकूण लाभार्थी: {getTotalBeneficiaries()}
            </Text>
          </View>
        </View>
      )}

      <ScrollView style={styles.content}>
        {monthlyData.length > 0 ? (
          <>
            <View style={styles.tableHeader}>
              <Text style={styles.tableHeaderText}>धान्याचे नाव</Text>
              <Text style={styles.tableHeaderText}>एकूण शिजवलेले (किलो)</Text>
              <Text style={styles.tableHeaderText}>दैनंदिन सरासरी (किलो)</Text>
              <Text style={styles.tableHeaderText}>लाभार्थी संख्या</Text>
            </View>

            {monthlyData.map((item, index) => (
              <View key={index} style={styles.tableRow}>
                <Text style={styles.tableCell}>{item.grainType}</Text>
                <Text style={styles.tableCell}>{item.totalCooked.toFixed(3)}</Text>
                <Text style={styles.tableCell}>{item.avgDaily.toFixed(3)}</Text>
                <Text style={styles.tableCell}>{item.totalBeneficiaries}</Text>
              </View>
            ))}

            <View style={styles.totalRow}>
              <Text style={styles.totalText}>एकूण:</Text>
              <Text style={styles.totalValue}>{getTotalCooked().toFixed(3)} किलो</Text>
              <Text style={styles.totalText}>लाभार्थी:</Text>
              <Text style={styles.totalValue}>{getTotalBeneficiaries()}</Text>
            </View>

            <View style={styles.signatureSection}>
              <Text style={styles.signatureLabel}>मुख्याध्यापक स्वाक्षरी:</Text>
              <View style={styles.signatureLine}></View>
              <Text style={styles.dateLabel}>दिनांक: {new Date().toLocaleDateString('hi-IN')}</Text>
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>अहवाल तयार करण्यासाठी वरील बटण दाबा</Text>
          </View>
        )}
      </ScrollView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>मासिक अहवाल निवड</Text>

            <Text style={styles.label}>महिना निवडा:</Text>
            <ScrollView style={styles.monthSelector} showsVerticalScrollIndicator={false}>
              {months.map((month) => (
                <TouchableOpacity
                  key={month.value}
                  style={[
                    styles.monthOption,
                    selectedMonth === month.value && styles.selectedMonth
                  ]}
                  onPress={() => setSelectedMonth(month.value)}
                >
                  <Text style={[
                    styles.monthOptionText,
                    selectedMonth === month.value && styles.selectedMonthText
                  ]}>
                    {month.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>वर्ष निवडा:</Text>
            <ScrollView style={styles.yearSelector} horizontal={true} showsHorizontalScrollIndicator={false}>
              {years.map((year) => (
                <TouchableOpacity
                  key={year}
                  style={[
                    styles.yearOption,
                    selectedYear === year && styles.selectedYear
                  ]}
                  onPress={() => setSelectedYear(year)}
                >
                  <Text style={[
                    styles.yearOptionText,
                    selectedYear === year && styles.selectedYearText
                  ]}>
                    {year}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>इयत्ता निवडा:</Text>
            <View style={styles.classSelector}>
              <TouchableOpacity
                style={[
                  styles.classOption,
                  classGroup === '1to5' && styles.selectedClass
                ]}
                onPress={() => setClassGroup('1to5')}
              >
                <Text style={[
                  styles.classOptionText,
                  classGroup === '1to5' && styles.selectedClassText
                ]}>
                  1 ते 5
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.classOption,
                  classGroup === '6to8' && styles.selectedClass
                ]}
                onPress={() => setClassGroup('6to8')}
              >
                <Text style={[
                  styles.classOptionText,
                  classGroup === '6to8' && styles.selectedClassText
                ]}>
                  6 ते 8
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>रद्द करा</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.generateReportButton, loading && styles.disabledButton]}
                onPress={generateMonthlyReport}
                disabled={loading}
              >
                <Text style={styles.generateReportButtonText}>
                  {loading ? 'तयार करत आहे...' : 'अहवाल तयार करा'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2E7D32',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  generateButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  generateButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  reportHeader: {
    backgroundColor: 'white',
    padding: 15,
    margin: 10,
    borderRadius: 8,
    elevation: 2,
  },
  reportTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  content: {
    flex: 1,
    padding: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    padding: 12,
    borderRadius: 5,
    marginBottom: 5,
  },
  tableHeaderText: {
    flex: 1,
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 12,
  },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 12,
    marginBottom: 2,
    borderRadius: 3,
    elevation: 1,
  },
  tableCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
  },
  totalRow: {
    flexDirection: 'row',
    backgroundColor: '#E8F5E8',
    padding: 15,
    marginTop: 10,
    borderRadius: 5,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1B5E20',
  },
  signatureSection: {
    backgroundColor: 'white',
    padding: 20,
    marginTop: 20,
    borderRadius: 8,
    elevation: 2,
  },
  signatureLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  signatureLine: {
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    marginBottom: 10,
    height: 40,
  },
  dateLabel: {
    fontSize: 14,
    textAlign: 'right',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 10,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    marginTop: 15,
  },
  monthSelector: {
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    marginBottom: 10,
  },
  monthOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectedMonth: {
    backgroundColor: '#E8F5E8',
  },
  monthOptionText: {
    fontSize: 14,
  },
  selectedMonthText: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  yearSelector: {
    marginBottom: 10,
  },
  yearOption: {
    padding: 12,
    marginRight: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
  },
  selectedYear: {
    backgroundColor: '#E8F5E8',
  },
  yearOptionText: {
    fontSize: 14,
  },
  selectedYearText: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  classSelector: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  classOption: {
    flex: 1,
    padding: 12,
    backgroundColor: '#f0f0f0',
    marginRight: 5,
    borderRadius: 5,
    alignItems: 'center',
  },
  selectedClass: {
    backgroundColor: '#E8F5E8',
  },
  classOptionText: {
    fontSize: 14,
  },
  selectedClassText: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cancelButton: {
    backgroundColor: '#f44336',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 5,
    flex: 0.45,
  },
  cancelButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  generateReportButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 5,
    flex: 0.45,
  },
  generateReportButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
});