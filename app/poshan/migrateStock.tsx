// app/poshan/migrateStock.tsx
import { getDatabase, ref, get, set } from 'firebase/database';
import { app } from '../../firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const migrateStockData = async () => {
  try {
    const udise = await AsyncStorage.getItem('loggedUdiseNo');
    if (!udise) throw new Error('UDISE नंबर नाही');

    const db = getDatabase(app);
    const oldPath = `poshan/${udise}/stock-separate`;
    const snapshot = await get(ref(db, oldPath));

    if (!snapshot.exists()) {
      console.log('No old stock data found');
      return;
    }

    const oldData = snapshot.val();

    // ✅ दुरुस्ती: की स्ट्रिंग म्हणून लिहा
    const newData = { '1to5': {}, '6to8': {} };

    for (const group of ['1to5', '6to8'] as const) {
      if (oldData[group]) {
        const firstDate = Object.keys(oldData[group])[0];
        const month = firstDate.slice(0, 7); // YYYY-MM
        const totalStock = oldData[group][firstDate].totalStock;

        if (!newData[group][month]) {
          newData[group][month] = {};
        }

        Object.keys(totalStock).forEach(grain => {
          newData[group][month][grain] = {
            opening: totalStock[grain],
            received: 0,
            total: totalStock[grain],
            closing: totalStock[grain]
          };
        });
      }
    }

    // Save new structured data
    await set(ref(db, `poshan/${udise}/stock`), newData);
    console.log('✅ स्टॉक माइग्रेशन यशस्वी');
    alert('स्टॉक डेटा नवीन स्वरूपात अपडेट झाला आहे');
  } catch (error) {
    console.error('Migration failed:', error);
    alert('माइग्रेशन अयशस्वी');
  }
};