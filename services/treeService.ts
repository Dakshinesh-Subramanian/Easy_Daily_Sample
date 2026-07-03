import AsyncStorage from '@react-native-async-storage/async-storage';
import { TreeResponse } from '../models/TreeResponse';
import { STORAGE_KEYS } from './BackgroundService';

const API_URL = 'https://www.tntreepedia.in/webservices/plantationapinew.php';
const STORAGE_KEY = '@tree_data';

export const fetchTreeData = async (): Promise<TreeResponse> => {
  try {
    // First try to get from cache
    const cachedData = await AsyncStorage.getItem(STORAGE_KEY);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    // If no cache, fetch from API
    const formData = new FormData();
    formData.append('task', 'getdata');

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
      },
      body: formData,
    });
    console.log("APICalling ,"+API_URL+" "+response);
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const responseData: TreeResponse = await response.json();
    
    // Store in cache
    //await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    if (responseData.status === 'true') {
        const result = responseData.result;
        const currentDate = new Date().toISOString();

        // Store main tree data
        await AsyncStorage.setItem(STORAGE_KEYS.TREE_DATA, JSON.stringify({
          page: 1,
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
            page: 1,
            dateAndTime: currentDate,
            data: result["Models Info"]
          }));
        }

        if (result["Intercrops Info"]?.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.INTERCROP_INFO, JSON.stringify({
            page: 1,
            dateAndTime: currentDate,
            data: result["Intercrops Info"]
          }));
        }

        
      }
    
    return responseData;
  } catch (error) {
    console.error('Error fetching tree data:', error);
    throw error;
  }
};

export const clearTreeData = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing tree data:', error);
    throw error;
  }
}; 