// screens/DailyEntry.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Modal } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { menuData } from '@/data/menuData';

const DailyEntry = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedMenu, setSelectedMenu] = useState('');
  const [beneficiaries1to5, setBeneficiaries1to5] = useState('');
  const [beneficiaries6to8, setBeneficiaries6to8] = useState('');
  const [entries, setEntries] = useState<any[]>([]);
  const [stockData, setStockData] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const fetchData = async () => {
    const q = query(collection(db, 'dailyEntries'), orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setEntries(list);
  };

  const fetchStockData = async () => {
    const q = query(collection(db, 'stockRegister'), orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    const stockList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setStockData(stockList);
  };

  useEffect(() => {
    fetchData();
    fetchStockData();
  }, []);

  // Map grain names for stock matching
  const mapGrainNameForStock = (grainName: string) => {
    const grainMapping: Record<string, string> = {
      'डाळ': 'तूर डाळ',
      'वाटाणा': 'वाटाणा',
      'हरभरा': 'चणा',
      'अखा मुग': 'अखा मुग',
      'मटकी': 'मटकी',
      'अखा मसूर': 'मसूरडाळ',
      'मीठ': 'मीठ',
      'हळद': 'हळद',
      'कांदा लसुन मसाला': 'कांदा लसुन मसाला',
      'मोहरी': 'मोहरी',
      'तेल': 'सोयाबीन खाद्यतेल',
      'जिरे': 'जिरे',
      'तांदूळ': 'तांदूळ'
    };
    
    for (const [key, value] of Object.entries(grainMapping)) {
      if (grainName.includes(key)) {
        return value;
      }
    }
    return grainName;
  };

  const checkStockAvailability = (requiredGrains: Record<string, number>) => {
    const insufficientItems: string[] = [];
    
    try {
      Object.entries(requiredGrains).forEach(([grainKey, requiredQty]) => {
        if (typeof requiredQty !== 'number' || isNaN(requiredQty)) return;
        
        const grainName = grainKey.replace(/ \(.*\)/, '');
        const stockGrainName = mapGrainNameForStock(grainName);
        const isFor1to5 = grainKey.includes('(1to5)');
        
        // Find latest stock for this grain
        const stockItem = stockData.find(item => item.name === stockGrainName);
        
        if (stockItem) {
          const availableStock = isFor1to5 ? stockItem.class1to5Stock : stockItem.class6to8Stock;
          if (availableStock < requiredQty) {
            insufficientItems.push(`${stockGrainName} (आवश्यक: ${requiredQty.toFixed(3)} kg, उपलब्ध: ${availableStock} kg)`);
          }
        } else {
          insufficientItems.push(`${stockGrainName} (साठा नाही)`);
        }
      });
    } catch (error) {
      console.error('Error checking stock availability:', error);
    }
    
    return insufficientItems;
  };

  const updateStockAfterEntry = async (requiredGrains: Record<string, number>) => {
    const stockUpdates: Promise<void>[] = [];
    
    try {
      Object.entries(requiredGrains).forEach(([grainKey, usedQty]) => {
        if (typeof usedQty !== 'number' || isNaN(usedQty)) return;
        
        const grainName = grainKey.replace(/ \(.*\)/, '');
        const stockGrainName = mapGrainNameForStock(grainName);
        const isFor1to5 = grainKey.includes('(1to5)');
        
        // Find stock item to update
        const stockItem = stockData.find(item => item.name === stockGrainName);
        
        if (stockItem && stockItem.id) {
          const currentStock1to5 = stockItem.class1to5Stock || 0;
          const currentStock6to8 = stockItem.class6to8Stock || 0;
          
          const newStock1to5 = isFor1to5 ? currentStock1to5 - usedQty : currentStock1to5;
          const newStock6to8 = !isFor1to5 ? currentStock6to8 - usedQty : currentStock6to8;
          
          const updatePromise = updateDoc(doc(db, 'stockRegister', stockItem.id), {
            class1to5Stock: newStock1to5,  // Allow negative values
            class6to8Stock: newStock6to8   // Allow negative values
          });
          
          stockUpdates.push(updatePromise);
        }
      });
      
      await Promise.all(stockUpdates);
    } catch (error) {
      console.error('Error updating stock:', error);
      throw error;
    }
  };

  // Fixed calculateRequiredGrains function
  const calculateRequiredGrains = () => {
    const countMap = {
      '1to5': parseInt(beneficiaries1to5 || '0'),
      '6to8': parseInt(beneficiaries6to8 || '0'),
    };
    const result: Record<string, number> = {};

    ['1to5', '6to8'].forEach(group => {
      const count = countMap[group];
      if (!count || !selectedMenu) return;
      Object.entries(menuData[selectedMenu]?.[group] || {}).forEach(([k, _]) => {
        let actualGrams = 0;
        if (["डाळ", "वाटाणा", "हरभरा", "अखा मुग", "मटकी", "अखा मसूर"].some(item => k.includes(item))) {
          actualGrams = group === '1to5' ? 20 : 30;
        } else if (k === 'मीठ') {
          actualGrams = group === '1to5' ? 2 : 3;
        } else if (k === 'हळद') {
          actualGrams = 0.2;
        } else if (k === 'कांदा लसुन मसाला') {
          actualGrams = group === '1to5' ? 0.45 : 0.8;
        } else if (k === 'मोहरी') {
          actualGrams = group === '1to5' ? 0.2 : 3;
        } else if (k === 'तेल') {
          actualGrams = group === '1to5' ? 5 : 7.5;
        } else if (k === 'जिरे') {
          actualGrams = group === '1to5' ? 0.2 : 3;
        } else if (k === 'तांदूळ') {
          actualGrams = group === '1to5' ? 100 : 150;
        } else {
          actualGrams = 0;
        }
        const key = `${k} (${group})`;
        result[key] = +(actualGrams * count / 1000).toFixed(3);
      });
    });
    return result;
  };

  const saveEntry = async () => {
    if (!selectedMenu) {
      Alert.alert('त्रुटी', 'कृपया मेनू निवडा');
      return;
    }
    
    if (!beneficiaries1to5 && !beneficiaries6to8) {
      Alert.alert('त्रुटी', 'कृपया किमान एका गटाची लाभार्थी संख्या प्रविष्ट करा');
      return;
    }

    const dateStr = selectedDate.toISOString().split('T')[0];
    
    // Check if entry already exists for this date
    const existingEntry = entries.find(e => e.date === dateStr);
    if (existingEntry) {
      Alert.alert('त्रुटी', 'या तारखेसाठी आधीच नोंद आहे');
      return;
    }

    const grains = calculateRequiredGrains();
    
    // Check stock availability before saving
    const insufficientItems = checkStockAvailability(grains);
    if (insufficientItems.length > 0) {
      Alert.alert(
        'अपुरा साठा', 
        `खालील वस्तूंचा अपुरा साठा आहे:\n\n${insufficientItems.join('\n')}`,
        [
          { text: 'रद्द करा', style: 'cancel' },
          { 
            text: 'तरीही जतन करा', 
            onPress: async () => {
              await saveEntryWithStockUpdate(grains, dateStr);
            }
          }
        ]
      );
      return;
    }
    
    await saveEntryWithStockUpdate(grains, dateStr);
  };

  const saveEntryWithStockUpdate = async (grains: Record<string, number>, dateStr: string) => {
    try {
      // Create single entry with all grain data
      const entryData = {
        date: dateStr,
        menu1to5: selectedMenu,
        menu6to8: selectedMenu,
        beneficiaries1to5: parseInt(beneficiaries1to5 || '0'),
        beneficiaries6to8: parseInt(beneficiaries6to8 || '0'),
        grains: grains,
        timestamp: new Date()
      };

      await addDoc(collection(db, 'dailyEntries'), entryData);
      
      // Update stock quantities
      await updateStockAfterEntry(grains);
      
      Alert.alert('जतन झाले', 'नोंद साठवली गेली आणि साठा अपडेट झाला');
      setModalVisible(false);
      setSelectedMenu('');
      setBeneficiaries1to5('');
      setBeneficiaries6to8('');
      fetchData();
      fetchStockData(); // Refresh stock data
    } catch (error) {
      console.error('Error saving entry:', error);
      Alert.alert('त्रुटी', 'नोंद साठवताना समस्या आली');
    }
  };

  const deleteEntry = async (id: string) => {
    await deleteDoc(doc(db, 'dailyEntries', id));
    fetchData();
  };

  // Group entries by date for better display
  const groupedEntries = entries.reduce((acc, entry) => {
    const date = entry.date;
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(entry);
    return acc;
  }, {} as Record<string, any[]>);

  const renderTableHeader = () => (
    <View style={{ 
      flexDirection: 'row', 
      backgroundColor: '#4CAF50', 
      padding: 8,
      borderTopWidth: 2,
      borderBottomWidth: 1,
      borderColor: '#333'
    }}>
      <Text style={[styles.headerCell, { width: 80 }]}>दिनांक</Text>
      <Text style={[styles.headerCell, { width: 120 }]}>आजचा आहार (1-5)</Text>
      <Text style={[styles.headerCell, { width: 120 }]}>आजचा आहार (6-8)</Text>
      <Text style={[styles.headerCell, { width: 70 }]}>लाभार्थी (1-5)</Text>
      <Text style={[styles.headerCell, { width: 70 }]}>लाभार्थी (6-8)</Text>
      <Text style={[styles.headerCell, { width: 70 }]}>तांदूळ</Text>
      <Text style={[styles.headerCell, { width: 60 }]}>डाळ</Text>
      <Text style={[styles.headerCell, { width: 50 }]}>तेल</Text>
      <Text style={[styles.headerCell, { width: 50 }]}>मीठ</Text>
      <Text style={[styles.headerCell, { width: 60 }]}>मसाला</Text>
      <Text style={[styles.headerCell, { width: 50 }]}>हळद</Text>
      <Text style={[styles.headerCell, { width: 50 }]}>जिरे</Text>
      <Text style={[styles.headerCell, { width: 60 }]}>मोहरी</Text>
      <Text style={[styles.headerCell, { width: 50 }]}>Action</Text>
    </View>
  );

  const renderTableRow = (entry: any, index: number) => {
    const rowStyle = {
      flexDirection: 'row' as const,
      backgroundColor: index % 2 === 0 ? '#f9f9f9' : 'white',
      padding: 4,
      borderBottomWidth: 1,
      borderColor: '#ddd',
      minHeight: 40,
      alignItems: 'center' as const
    };

    // Calculate total grains for display
    const getTotalGrainValue = (grainName: string) => {
      if (!entry.grains || typeof entry.grains !== 'object') return '0';
      let total = 0;
      try {
        Object.entries(entry.grains).forEach(([key, value]) => {
          if (key.includes(grainName)) {
            const numValue = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
            total += numValue;
          }
        });
        return total.toFixed(3);
      } catch (error) {
        console.error('Error calculating grain value:', error);
        return '0';
      }
    };

    return (
      <View key={`${entry.id}-${index}`} style={rowStyle}>
        <Text style={[styles.cell, { width: 80 }]}>{String(entry.date || '')}</Text>
        <Text style={[styles.cell, { width: 120 }]}>{String(entry.menu1to5 || entry.menuItem || '')}</Text>
        <Text style={[styles.cell, { width: 120 }]}>{String(entry.menu6to8 || entry.menuItem || '')}</Text>
        <Text style={[styles.cell, { width: 70 }]}>{String(entry.beneficiaries1to5 || entry.beneficiaries || 0)}</Text>
        <Text style={[styles.cell, { width: 70 }]}>{String(entry.beneficiaries6to8 || entry.beneficiaries || 0)}</Text>
        <Text style={[styles.cell, { width: 70 }]}>{getTotalGrainValue('तांदूळ')}</Text>
        <Text style={[styles.cell, { width: 60 }]}>{getTotalGrainValue('डाळ')}</Text>
        <Text style={[styles.cell, { width: 50 }]}>{getTotalGrainValue('तेल')}</Text>
        <Text style={[styles.cell, { width: 50 }]}>{getTotalGrainValue('मीठ')}</Text>
        <Text style={[styles.cell, { width: 60 }]}>{getTotalGrainValue('मसाला')}</Text>
        <Text style={[styles.cell, { width: 50 }]}>{getTotalGrainValue('हळद')}</Text>
        <Text style={[styles.cell, { width: 50 }]}>{getTotalGrainValue('जिरे')}</Text>
        <Text style={[styles.cell, { width: 60 }]}>{getTotalGrainValue('मोहरी')}</Text>
        <TouchableOpacity 
          onPress={() => deleteEntry(entry.id)} 
          style={{ 
            width: 50, 
            backgroundColor: 'red', 
            padding: 4, 
            borderRadius: 4,
            alignItems: 'center'
          }}
        >
          <Text style={{ color: 'white', fontSize: 12 }}>🗑️</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const styles = {
    headerCell: {
      color: 'white',
      fontWeight: 'bold' as const,
      fontSize: 11,
      textAlign: 'center' as const,
      paddingVertical: 4,
      borderRightWidth: 1,
      borderColor: 'white'
    },
    cell: {
      fontSize: 10,
      textAlign: 'center' as const,
      paddingVertical: 2,
      borderRightWidth: 1,
      borderColor: '#ddd',
      flexWrap: 'wrap' as const
    }
  };

  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: 'white' }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#333' }}>
        दैनंदिन नोंदी
      </Text>

      <TouchableOpacity 
        onPress={() => setModalVisible(true)} 
        style={{ 
          marginBottom: 15, 
          backgroundColor: '#4CAF50', 
          padding: 12,
          borderRadius: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5
        }}
      >
        <Text style={{ color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: 16 }}>
          + नवी नोंद जोडा
        </Text>
      </TouchableOpacity>

      {/* Date Filter */}
      <View style={{ marginBottom: 10 }}>
        <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>📅 तारीख निवडा:</Text>
        <TouchableOpacity 
          onPress={() => setShowPicker(true)} 
          style={{ 
            backgroundColor: '#f0f0f0', 
            padding: 10, 
            borderRadius: 5,
            borderWidth: 1,
            borderColor: '#ddd'
          }}
        >
          <Text style={{ textAlign: 'center' }}>{selectedDate.toLocaleDateString('mr-IN')}</Text>
        </TouchableOpacity>
      </View>

      {showPicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowPicker(false);
            if (date) setSelectedDate(date);
          }}
        />
      )}

      {/* Table Display */}
      <ScrollView horizontal style={{ flex: 1 }}>
        <View style={{ borderWidth: 2, borderColor: '#333' }}>
          {renderTableHeader()}
          <ScrollView style={{ maxHeight: 400 }}>
            {entries
              .filter(e => e.date === selectedDate.toISOString().split('T')[0])
              .map((entry, index) => renderTableRow(entry, index))
            }
          </ScrollView>
        </View>
      </ScrollView>

      {/* Entry Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={false}>
        <ScrollView style={{ padding: 20, backgroundColor: 'white' }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' }}>
            नवी नोंद
          </Text>

          <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>📆 तारीख:</Text>
          <TouchableOpacity 
            onPress={() => setShowPicker(true)} 
            style={{ 
              backgroundColor: '#f0f0f0', 
              padding: 12, 
              marginBottom: 15,
              borderRadius: 5,
              borderWidth: 1,
              borderColor: '#ddd'
            }}
          >
            <Text style={{ textAlign: 'center' }}>{selectedDate.toDateString()}</Text>
          </TouchableOpacity>

          <Text style={{ marginBottom: 5, fontWeight: 'bold' }}>🍛 मेनू निवडा:</Text>
          <View style={{ 
            borderWidth: 1, 
            borderColor: '#ddd', 
            borderRadius: 5, 
            marginBottom: 15,
            backgroundColor: 'white'
          }}>
            <Picker
              selectedValue={selectedMenu}
              onValueChange={(itemValue) => setSelectedMenu(itemValue)}
              style={{ height: 50 }}
            >
              <Picker.Item label="मेनू निवडा" value="" />
              {Object.entries(menuData).map(([name]) => (
                <Picker.Item key={name} label={name} value={name} />
              ))}
            </Picker>
          </View>

          <Text style={{ marginBottom: 5, fontWeight: 'bold' }}>👥 लाभार्थी संख्या (1 ते 5):</Text>
          <TextInput 
            value={beneficiaries1to5} 
            onChangeText={setBeneficiaries1to5} 
            keyboardType="numeric" 
            placeholder="संख्या प्रविष्ट करा"
            style={{ 
              borderWidth: 1, 
              padding: 12, 
              marginBottom: 15,
              borderRadius: 5,
              borderColor: '#ddd',
              backgroundColor: 'white'
            }} 
          />

          <Text style={{ marginBottom: 5, fontWeight: 'bold' }}>👥 लाभार्थी संख्या (6 ते 8):</Text>
          <TextInput 
            value={beneficiaries6to8} 
            onChangeText={setBeneficiaries6to8} 
            keyboardType="numeric" 
            placeholder="संख्या प्रविष्ट करा"
            style={{ 
              borderWidth: 1, 
              padding: 12, 
              marginBottom: 15,
              borderRadius: 5,
              borderColor: '#ddd',
              backgroundColor: 'white'
            }} 
          />

          {selectedMenu && (beneficiaries1to5 || beneficiaries6to8) && (
            <View style={{ 
              backgroundColor: '#f9f9f9', 
              padding: 15, 
              marginVertical: 15,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: '#e0e0e0'
            }}>
              <Text style={{ fontWeight: 'bold', marginBottom: 10, color: '#333' }}>
                🥣 आवश्यक धान्य:
              </Text>
              {(() => {
                try {
                  const grains = calculateRequiredGrains();
                  const grainEntries = Object.entries(grains);
                  
                  if (grainEntries.length === 0) {
                    return <Text style={{ color: '#999' }}>कोणतेही धान्य गणना करता आली नाही</Text>;
                  }
                  
                  return grainEntries.map(([grain, qty]) => {
                    const safeQty = typeof qty === 'number' && !isNaN(qty) ? qty.toFixed(3) : '0.000';
                    return (
                      <Text key={grain} style={{ marginBottom: 3, color: '#555' }}>
                        • {String(grain)}: {safeQty} किलो
                      </Text>
                    );
                  });
                } catch (error) {
                  console.error('Error rendering grains:', error);
                  return <Text style={{ color: 'red' }}>धान्य गणना करताना त्रुटी</Text>;
                }
              })()}
            </View>
          )}

          <TouchableOpacity 
            onPress={saveEntry} 
            style={{ 
              backgroundColor: '#4CAF50', 
              padding: 15,
              borderRadius: 8,
              marginBottom: 10,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,
              elevation: 5
            }}
          >
            <Text style={{ 
              color: 'white', 
              textAlign: 'center', 
              fontWeight: 'bold',
              fontSize: 16 
            }}>
              ✅ जतन करा
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => setModalVisible(false)} 
            style={{ 
              backgroundColor: '#757575', 
              padding: 15,
              borderRadius: 8
            }}
          >
            <Text style={{ 
              color: 'white', 
              textAlign: 'center', 
              fontWeight: 'bold',
              fontSize: 16 
            }}>
              ❌ रद्द करा
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal>
    </View>
  );
};

export default DailyEntry;