import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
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
  month: string;
  grainType: string;
  totalCooked: number;
  totalBeneficiaries: number;
  avgDaily: number;
}

interface AnnualSummary {
  grainType: string;
  totalCooked: number;
  monthlyAverage: number;
  maxBeneficiaries: number;
}

export default function AnnualReport() {
  const [annualData, setAnnualData] = useState<AnnualSummary[]>([]);
  const [monthlyBreakdown, setMonthlyBreakdown] = useState<MonthlyData[]>([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [classGroup, setClassGroup] = useState<'1to5' | '6to8'>('1to5');
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showMonthlyBreakdown, setShowMonthlyBreakdown] = useState(false);

  const years = ['2023', '2024', '2025', '2026'];
  const months = [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
  ];

  useEffect(() => {
    setSelectedYear(String(new Date().getFullYear()));
  }, []);

  const generateAnnualReport = async () => {
    if (!selectedYear) {
      Alert.alert('त्रुटी', 'वर्ष निवडा');
      return;
    }

    setLoading(true);
    try {
      const startDate = `${selectedYear}-01-01`;
      const endDate = `${selectedYear}-12-31`;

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

      // Group by grain type and month
      const grainMonthData: { [key: string]: { [month: string]: MonthlyData } } = {};
      const grainAnnualData: { [key: string]: AnnualSummary } = {};

      entries.forEach(entry => {
        const month = entry.date.substring(5, 7); // Get month from YYYY-MM-DD
        const monthIndex = parseInt(month) - 1;
        const monthName = months[monthIndex];

        // Initialize grain data if not exists
        if (!grainMonthData[entry.grainType]) {
          grainMonthData[entry.grainType] = {};
        }

        if (!grainMonthData[entry.grainType][monthName]) {
          grainMonthData[entry.grainType][monthName] = {
            month: monthName,
            grainType: entry.grainType,
            totalCooked: 0,
            totalBeneficiaries: 0,
            avgDaily: 0
          };
        }

        if (!grainAnnualData[entry.grainType]) {
          grainAnnualData[entry.grainType] = {
            grainType: entry.grainType,
            totalCooked: 0,
            monthlyAverage: 0,
            maxBeneficiaries: 0
          };
        }

        // Update monthly data
        grainMonthData[entry.grainType][monthName].totalCooked += entry.cookedAmount;
        grainMonthData[entry.grainType][monthName].totalBeneficiaries = Math.max(
          grainMonthData[entry.grainType][monthName].totalBeneficiaries,
          entry.beneficiaries
        );

        // Update annual data
        grainAnnualData[entry.grainType].totalCooked += entry.cookedAmount;
        grainAnnualData[entry.grainType].maxBeneficiaries = Math.max(
          grainAnnualData[entry.grainType].maxBeneficiaries,
          entry.beneficiaries
        );
      });

      // Calculate monthly averages for annual data
      Object.values(grainAnnualData).forEach(data => {
        data.monthlyAverage = data.totalCooked / 12; // Average over 12 months
      });

      // Calculate daily averages for monthly data
      Object.values(grainMonthData).forEach(grainData => {
        Object.values(grainData).forEach(monthData => {
          const daysInMonth = 30; // Approximate days in month
          monthData.avgDaily = monthData.totalCooked / daysInMonth;
        });
      });

      // Flatten monthly data for display
      const flatMonthlyData: MonthlyData[] = [];
      Object.values(grainMonthData).forEach(grainData => {
        Object.values(grainData).forEach(monthData => {
          flatMonthlyData.push(monthData);
        });
      });

      setAnnualData(Object.values(grainAnnualData));
      setMonthlyBreakdown(flatMonthlyData);
      setModalVisible(false);
    } catch (error) {
      console.error('Error generating annual report:', error);
      Alert.alert('त्रुटी', 'वार्षिक अहवाल तयार करताना समस्या आली');
    }
    setLoading(false);
  };

  const getTotalAnnualCooked = () => {
    return annualData.reduce((sum, item) => sum + item.totalCooked, 0);
  };

  const getMaxBeneficiaries = () => {
    if (annualData.length === 0) return 0;
    return Math.max(...annualData.map(item => item.maxBeneficiaries));
  };

  const exportReport = () => {
    Alert.alert('निर्यात', 'अहवाल निर्यात करण्याची सुविधा लवकरच उपलब्ध होईल');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>वार्षिक अहवाल</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.generateButton}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.generateButtonText}>अहवाल तयार करा</Text>
          </TouchableOpacity>
          {annualData.length > 0 && (
            <TouchableOpacity
              style={styles.exportButton}
              onPress={exportReport}
            >
              <Text style={styles.exportButtonText}>निर्यात</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {annualData.length > 0 && (
        <View style={styles.reportHeader}>
          <Text style={styles.reportTitle}>
            वार्षिक उपयोगिता अहवाल - {selectedYear}
          </Text>
          <Text style={styles.reportSubtitle}>
            इयत्ता {classGroup === '1to5' ? '1 ते 5' : '6 ते 8'}
          </Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryText}>
              वार्षिक एकूण: {getTotalAnnualCooked().toFixed(2)} किलो
            </Text>
            <Text style={styles.summaryText}>
              कमाल लाभार्थी: {getMaxBeneficiaries()}
            </Text>
          </View>
        </View>
      )}

      <ScrollView style={styles.content}>
        {annualData.length > 0 ? (
          <>
            <View style={styles.toggleButtons}>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  !showMonthlyBreakdown && styles.activeToggle
                ]}
                onPress={() => setShowMonthlyBreakdown(false)}
              >
                <Text style={[
                  styles.toggleButtonText,
                  !showMonthlyBreakdown && styles.activeToggleText
                ]}>
                  वार्षिक सारांश
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  showMonthlyBreakdown && styles.activeToggle
                ]}
                onPress={() => setShowMonthlyBreakdown(true)}
              >
                <Text style={[
                  styles.toggleButtonText,
                  showMonthlyBreakdown && styles.activeToggleText
                ]}>
                  मासिक तपशील
                </Text>
              </TouchableOpacity>
            </View>

            {!showMonthlyBreakdown ? (
              <>
                <View style={styles.tableHeader}>
                  <Text style={styles.tableHeaderText}>धान्याचे नाव</Text>
                  <Text style={styles.tableHeaderText}>वार्षिक एकूण (किलो)</Text>
                  <Text style={styles.tableHeaderText}>मासिक सरासरी (किलो)</Text>
                  <Text style={styles.tableHeaderText}>कमाल लाभार्थी</Text>
                </View>

                {annualData.map((item, index) => (
                  <View key={index} style={styles.tableRow}>
                    <Text style={styles.tableCell}>{item.grainType}</Text>
                    <Text style={styles.tableCell}>{item.totalCooked.toFixed(3)}</Text>
                    <Text style={styles.tableCell}>{item.monthlyAverage.toFixed(3)}</Text>
                    <Text style={styles.tableCell}>{item.maxBeneficiaries}</Text>
                  </View>
                ))}

                <View style={styles.totalRow}>
                  <Text style={styles.totalText}>वार्षिक एकूण:</Text>
                  <Text style={styles.totalValue}>{getTotalAnnualCooked().toFixed(3)} किलो</Text>
                  <Text style={styles.totalText}>कमाल लाभार्थी:</Text>
                  <Text style={styles.totalValue}>{getMaxBeneficiaries()}</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.tableHeader}>
                  <Text style={styles.tableHeaderText}>महिना</Text>
                  <Text style={styles.tableHeaderText}>धान्य</Text>
                  <Text style={styles.tableHeaderText}>एकूण (किलो)</Text>
                  <Text style={styles.tableHeaderText}>दैनंदिन सरासरी</Text>
                  <Text style={styles.tableHeaderText}>लाभार्थी</Text>
                </View>

                {monthlyBreakdown.map((item, index) => (
                  <View key={index} style={styles.tableRow}>
                    <Text style={styles.tableCell}>{item.month}</Text>
                    <Text style={styles.tableCell}>{item.grainType}</Text>
                    <Text style={styles.tableCell}>{item.totalCooked.toFixed(3)}</Text>
                    <Text style={styles.tableCell}>{item.avgDaily.toFixed(3)}</Text>
                    <Text style={styles.tableCell}>{item.totalBeneficiaries}</Text>
                  </View>
                ))}
              </>
            )}

            <View style={styles.chartSection}>
              <Text style={styles.chartTitle}>वार्षिक वापर आकडेवारी</Text>
              <View style={styles.chartPlaceholder}>
                <Text style={styles.chartPlaceholderText}>
                  चार्ट येथे दिसेल (भविष्यात जोडले जाईल)
                </Text>
              </View>
            </View>

            <View style={styles.signatureSection}>
              <View style={styles.signatureRow}>
                <View style={styles.signatureItem}>
                  <Text style={styles.signatureLabel}>तयार केले:</Text>
                  <View style={styles.signatureLine}></View>
                  <Text style={styles.signatureRole}>शिक्षक</Text>
                </View>
                <View style={styles.signatureItem}>
                  <Text style={styles.signatureLabel}>तपासले:</Text>
                  <View style={styles.signatureLine}></View>
                  <Text style={styles.signatureRole}>मुख्याध्यापक</Text>
                </View>
              </View>
              <Text style={styles.dateLabel}>दिनांक: {new Date().toLocaleDateString('hi-IN')}</Text>
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>वार्षिक अहवाल तयार करण्यासाठी वरील बटण दाबा</Text>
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
            <Text style={styles.modalTitle}>वार्षिक अहवाल निवड</Text>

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
                onPress={generateAnnualReport}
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
  headerButtons: {
    flexDirection: 'row',
  },
  generateButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
    marginRight: 10,
  },
  generateButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  exportButton: {
    backgroundColor: '#FF9800',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  exportButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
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
    marginBottom: 5,
  },
  reportSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
    color: '#666',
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
  toggleButtons: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  toggleButton: {
    flex: 1,
    padding: 12,
    backgroundColor: '#f0f0f0',
    marginRight: 5,
    borderRadius: 5,
    alignItems: 'center',
  },
  activeToggle: {
    backgroundColor: '#2E7D32',
  },
  toggleButtonText: {
    fontSize: 14,
    color: '#666',
  },
  activeToggleText: {
    color: 'white',
    fontWeight: 'bold',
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
    fontSize: 11,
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
    fontSize: 10,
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
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B5E20',
  },
  chartSection: {
    backgroundColor: 'white',
    padding: 20,
    marginTop: 20,
    borderRadius: 8,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  chartPlaceholder: {
    height: 200,
    backgroundColor: '#f9f9f9',
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
  },
  chartPlaceholderText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  signatureSection: {
    backgroundColor: 'white',
    padding: 20,
    marginTop: 20,
    borderRadius: 8,
    elevation: 2,
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  signatureItem: {
    flex: 1,
    marginHorizontal: 10,
  },
  signatureLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  signatureLine: {
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    marginBottom: 5,
    height: 30,
  },
  signatureRole: {
    fontSize: 12,
    textAlign: 'center',
    color: '#666',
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
    maxHeight: '70%',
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