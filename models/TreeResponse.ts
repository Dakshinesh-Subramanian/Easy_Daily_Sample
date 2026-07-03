import { TreeInfo } from './TreeInfo';

export interface TreeTypeInfo {
  TreeType: string;
  TreeTypeTamil: string;
  Image: string;
  LastUpdate: string;
}

export interface DistrictInfo {
  District: string;
  DistrictTamil: string;
  DistrictImage: string;
  treetypes: string;
  treetypesTamil: string;
  LastUpdate: string;
}

export interface ContactInfo {
  serverId: string;
  District: string;
  DistrictTamil: string;
  Address: string;
  AddressTamil: string;
  PhoneNo: string;
  Email: string;
  LastUpdate: string;
  Direction: string;
}

export interface GlossaryInfo {
  Word: string;
  WordTamil: string;
  Meaning: string;
  MeaningTamil: string;
  LastUpdate: string;
}

export interface SchemeInfo {
  SchemeTitle: string;
  SchemeTitleTamil: string;
  Scheme1: string;
  Scheme2: string;
  Scheme3: string;
  Scheme4: string;
  Scheme1_Tamil: string;
  Scheme2_Tamil: string;
  Scheme3_Tamil: string;
  Scheme4_Tamil: string;
  LastUpdate: string;
}

export interface SoilInfo {
  Soil: string;
  SoilTamil: string;
  District: string;
  District_tamil: string;
  LastUpdate: string;
}

export interface TerrainInfo {
  Terrain: string;
  TerrainTamil: string;
  LastUpdate: string;
  District: string;
  District_tamil: string;
}

export interface RainfallInfo {
  Rainfall: string;
  RainfallTamil: string;
  LastUpdate: string;
  District: string;
  District_tamil: string;
}

export interface IntercropInfo {
  Treename: string;
  TreenameTamil: string;
  MaincropImage: string;
  Image: string;
  Description: string;
  Description_Tamil: string;
  LastUpdate: string;
}

export interface ModelInfo {
  Zone: string;
  Zone_Tamil: string;
  District: string;
  District_tamil: string;
  Image: string;
  Description: string;
  Description_Tamil: string;
  LastUpdate: string;
}

export interface GPSInfo {
  District: string;
  Office: string;
  Lattitude: string;
  Longitude: string;
}

export interface FormFactorInfo {
  serverId: string;
  tree: string;
  value: string;
}

export interface ReferenceInfo {
  serverId: string;
  reference: string;
  reference_tamil: string;
}

export interface ZoneInfo {
  zone: string;
  district: string;
  zone_tamil: string;
  district_tamil: string;
}

export interface TreeResponse {
  status: string;
  result: {
    "Treenames Info": TreeInfo[];
    "Treetypes Info": TreeTypeInfo[];
    "District Info": DistrictInfo[];
    "Contact us Info": ContactInfo[];
    "Glossary Info": GlossaryInfo[];
    "Scheme Info": SchemeInfo[];
    "Soil Info": SoilInfo[];
    "Terrain Info": TerrainInfo[];
    "Rainfall Info": RainfallInfo[];
    "Intercrops Info": IntercropInfo[];
    "Models Info": ModelInfo[];
    "Treecount Info": number;
    "GPS Info": GPSInfo[];
    "Form factor Info": FormFactorInfo[];
    "Reference Info": ReferenceInfo[];
    "Zones Info": ZoneInfo[];
    "Page count": number;
  };
  message: string;
  code: string;
} 