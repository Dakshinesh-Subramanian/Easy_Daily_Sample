import AsyncStorage from '@react-native-async-storage/async-storage';
import { SESSION_KEYS } from '../constants/apiEndpoints';

const API_URL = 'https://www.tntreepedia.in/webservices/plantationapinew.php';

export const STORAGE_KEYS = {
  USER_DATA: SESSION_KEYS.USER_DATA,
  TREE_DATA: '@tree_data',
  DISTRICT_LIST: '@district_list',
  TREE_TYPE_LIST: '@tree_type_list',
  GPS_INFO_LIST: '@gps_info_list',
  CONTACT_US_LIST: '@contact_us_list',
  SOIL_TYPE_LIST: '@soil_type_list',
  RAIN_FALL_LIST: '@rain_fall_list',
  TERRAIN_TYPE_LIST: '@terrain_type_list',
  SCHEME_LIST: '@scheme_list',
  GLOSSARY_LIST: '@glossary_list',
  ZONE_LIST: '@zone_list',
  FORM_FACTOR_ID: '@form_factor_id',
  MODEL_INFO: '@model_info',
  INTERCROP_INFO: '@intercrop_info',
};

class BackgroundService {
  private page: number = 1;
  private isRunning: boolean = false;

  async startService() {
    console.log("startService");
    if (this.isRunning) return;
    this.isRunning = true;
    await this.fetchData();
  }

  stopService() {
    this.isRunning = false;
  }

  private async fetchData() {
    try {
      await this.makeCall();
    } catch (error) {
      console.error('Error in fetchData:', error);
      this.stopService();
    }
  }

  private async makeCall() {
    if (!this.isRunning) return;

    try {
      const formData = new FormData();
      formData.append('task', 'getdata');
      formData.append('param', this.page.toString());
      console.log("makeCall"+" "+API_URL+" "+this.page);
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
        body: formData,
      });

      console.log("response "+formData +" "+response.status);

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const responseData = await response.json();
      
      if (responseData.status === 'true') {
        const result = responseData.result;
        const currentDate = new Date().toISOString();

        // Store main tree data
        await AsyncStorage.setItem(STORAGE_KEYS.TREE_DATA, JSON.stringify({
          page: this.page,
          dateAndTime: currentDate,
          treenamesInfo: result["Treenames Info"],
          pageCount: result["Page count"]
        }));

        // Store other data types
        if (result["District Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.DISTRICT_LIST, JSON.stringify({
            id: 'district_list',
            dateAndTime: currentDate,
            data: result["District Info"]
          }));
        }

        if (result["Treetypes Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.TREE_TYPE_LIST, JSON.stringify({
            id: 'tree_type_list',
            dateAndTime: currentDate,
            data: result["Treetypes Info"]
          }));
        }

        if (result["GPS Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.GPS_INFO_LIST, JSON.stringify({
            id: 'gps_info_list',
            dateAndTime: currentDate,
            data: result["GPS Info"]
          }));
        }

        if (result["Contact us Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.CONTACT_US_LIST, JSON.stringify({
            id: 'contact_us_list',
            dateAndTime: currentDate,
            data: result["Contact us Info"]
          }));
        }

        if (result["Soil Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.SOIL_TYPE_LIST, JSON.stringify({
            id: 'soil_type_list',
            dateAndTime: currentDate,
            data: result["Soil Info"]
          }));
        }

        if (result["Rainfall Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.RAIN_FALL_LIST, JSON.stringify({
            id: 'rain_fall_list',
            dateAndTime: currentDate,
            data: result["Rainfall Info"]
          }));
        }

        if (result["Terrain Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.TERRAIN_TYPE_LIST, JSON.stringify({
            id: 'terrain_type_list',
            dateAndTime: currentDate,
            data: result["Terrain Info"]
          }));
        }

        if (result["Scheme Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.SCHEME_LIST, JSON.stringify({
            id: 'scheme_list',
            dateAndTime: currentDate,
            data: result["Scheme Info"]
          }));
        }

        if (result["Glossary Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.GLOSSARY_LIST, JSON.stringify({
            id: 'glossary_list',
            dateAndTime: currentDate,
            data: result["Glossary Info"]
          }));
        }

        if (result["Zones Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.ZONE_LIST, JSON.stringify({
            id: 'zone_list',
            dateAndTime: currentDate,
            data: result["Zones Info"]
          }));
        }

        if (result["Form factor Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.FORM_FACTOR_ID, JSON.stringify({
            id: 'form_factor_id',
            dateAndTime: currentDate,
            data: result["Form factor Info"]
          }));
        }

        if (result["Models Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.MODEL_INFO, JSON.stringify({
            page: this.page,
            dateAndTime: currentDate,
            data: result["Models Info"]
          }));
        }

        if (result["Intercrops Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.INTERCROP_INFO, JSON.stringify({
            page: this.page,
            dateAndTime: currentDate,
            data: result["Intercrops Info"]
          }));
        }

        // Increment page and continue fetching if there's more data
        this.page++;
        if (this.page <= result["Page count"]) {
          setTimeout(() => this.makeCall(), 1000); // Add delay between calls
        } else {
          this.stopService();
        }
      }
    } catch (error) {
      console.error('Error in makeCall:', error);
      this.stopService();
    }
  }
}

export const backgroundService = new BackgroundService(); 