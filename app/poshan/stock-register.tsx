import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { collection, addDoc, getDocs, updateDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';

interface StockItem {
  id?: string;
  name: string;
  class1to5Stock: number;
  class6to8Stock: number;
  date: string;
}

const grainList = [
  'तांदूळ', 'वाटाणा', 'मटकी', 'मसूरडाळ', 'मूगडाळ',
  'चवळी', 'चणा', 'अखा मुग', 'तूर डाळ', 'मीठ',
  'हळद', 'कांदा लसुन मसाला', 'मोहरी', 'सोयाबीन खाद्यतेल',
  'सोयाबीन वडी', 'जिरे'
];

export default function StockRegister() {
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedGrain, setSelectedGrain] = useState('');
  const [class1to5Qty, setClass1to5Qty] = useState('');
  const [class6to8Qty, setClass6to8Qty] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStockData();
  }, []);

  const fetchStockData = async () => {
    try {
      const q = query(collection(db, 'stockRegister'), orderBy('date', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StockItem[];
      setStockData(data);
    } catch (error) {
      console.error('Error fetching stock data:', error);
      Alert.alert('त्रुटी', 'डेटा लोड करताना समस्या आली');
    }
  };

  const addStock = async () => {
    if (!selectedGrain || !class1to5Qty || !class6to8Qty) {
      Alert.alert('त्रुटी', 'सर्व माहिती भरा');
      return;
    }

    setLoading(true);
    try {
      const newStock: StockItem = {
        name: selectedGrain,
        class1to5Stock: parseFloat(class1to5Qty),
        class6to8Stock: parseFloat(class6to8Qty),
        date: selectedDate.toISOString().split('T')[0]
      };

      await addDoc(collection(db, 'stockRegister'), newStock);
      
      Alert.alert('यशस्वी', 'साठा नोंद झाला');
      setModalVisible(false);
      resetForm();
      fetchStockData();
    } catch (error) {
      console.error('Error adding stock:', error);
      Alert.alert('त्रुटी', 'साठा नोंदवताना समस्या आली');
    }
    setLoading(false);
  };

  const resetForm = () => {
    setSelectedGrain('');
    setClass1to5Qty('');
    setClass6to8Qty('');
    setSelectedDate(new Date());
  };

  const updateStock = async (itemId: string, newQty1to5: number, newQty6to8: number) => {
    try {
      const docRef = doc(db, 'stockRegister', itemId);
      await updateDoc(docRef, {
        class1to5Stock: newQty1to5,
        class6to8Stock: newQty6to8
      });
      fetchStockData();
      Alert.alert('यशस्वी', 'साठा अपडेट झाला');
    } catch (error) {
      console.error('Error updating stock:', error);
      Alert.alert('त्रुटी', 'साठा अपडेट करताना समस्या आली');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>धान्य साठा नोंदणी</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+ नवा साठा</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableHeaderText}>धान्याचे नाव</Text>
          <Text style={styles.tableHeaderText}>इयत्ता 1-5</Text>
          <Text style={styles.tableHeaderText}>इयत्ता 6-8</Text>
          <Text style={styles.tableHeaderText}>दिनांक</Text>
        </View>

        {stockData.map((item, index) => (
          <View key={item.id || index} style={styles.tableRow}>
            <Text style={styles.tableCell}>{item.name}</Text>
            <Text style={styles.tableCell}>{item.class1to5Stock} किलो</Text>
            <Text style={styles.tableCell}>{item.class6to8Stock} किलो</Text>
            <Text style={styles.tableCell}>{item.date}</Text>
          </View>
        ))}
      </ScrollView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>नवा साठा नोंदवा</Text>

            {/* Date Picker */}
            <Text style={styles.label}>📅 तारीख:</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateText}>
                {selectedDate.toLocaleDateString('mr-IN')}
              </Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (date) setSelectedDate(date);
                }}
              />
            )}

            <Text style={styles.label}>धान्य निवडा:</Text>
            <ScrollView style={styles.grainSelector} showsVerticalScrollIndicator={false}>
              {grainList.map((grain) => (
                <TouchableOpacity
                  key={grain}
                  style={[
                    styles.grainOption,
                    selectedGrain === grain && styles.selectedGrain
                  ]}
                  onPress={() => setSelectedGrain(grain)}
                >
                  <Text style={[
                    styles.grainOptionText,
                    selectedGrain === grain && styles.selectedGrainText
                  ]}>
                    {grain}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>इयत्ता 1-5 साठा (किलो):</Text>
            <TextInput
              style={styles.input}
              value={class1to5Qty}
              onChangeText={setClass1to5Qty}
              placeholder="0.00"
              keyboardType="numeric"
            />

            <Text style={styles.label}>इयत्ता 6-8 साठा (किलो):</Text>
            <TextInput
              style={styles.input}
              value={class6to8Qty}
              onChangeText={setClass6to8Qty}
              placeholder="0.00"
              keyboardType="numeric"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Text style={styles.cancelButtonText}>रद्द करा</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveButton, loading && styles.disabledButton]}
                onPress={addStock}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'जतन करत आहे...' : 'जतन करा'}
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
  addButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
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
    fontSize: 14,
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
    fontSize: 13,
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
    marginTop: 10,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },
  dateText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#333',
  },
  grainSelector: {
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    marginBottom: 10,
  },
  grainOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectedGrain: {
    backgroundColor: '#E8F5E8',
  },
  grainOptionText: {
    fontSize: 14,
  },
  selectedGrainText: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 12,
    fontSize: 16,
    marginBottom: 10,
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
  saveButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 5,
    flex: 0.45,
  },
  saveButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
});