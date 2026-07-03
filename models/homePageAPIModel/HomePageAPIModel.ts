// To parse this data:
//
//   import { Convert, HomePageAPIModel } from "./file";
//
//   const homePageAPIModel = Convert.toHomePageAPIModel(json);
//
// These functions will throw an error if the JSON doesn't
// match the expected interface, even if the JSON is valid.

export interface HomePageAPIModel {
    responsecode: string;
    message:      string;
    timestamp:    Date;
    response:     Response;
}

export interface Response {
    FeaturedProductsView:       boolean;
    pickUpView:                 boolean;
    bonusView:                  boolean;
    isPlayStoreRatingEnabled:   boolean;
    locationOutletMessage:      string;
    vendorAdditionalInfoList:   VendorAdditionalInfoList[];
    remainingCount:             number;
    feedback:                   boolean;
    instaView:                  boolean;
    userPinSet:                 boolean;
    pdfView:                    boolean;
    cartGroceryCount:           string;
    bottleReturnEnabled:        boolean;
    howToUserVideoUrl:          string;
    deliverySlotListMap:        DeliverySlotListMap;
    userSession:                null;
    serverTime:                 ServerTime;
    multiLanguageView:          boolean;
    collectedCount:             number;
    subscriptionView:           boolean;
    mainCategoryList:           MainCategoryList[];
    topProductsView:            boolean;
    videoBlogView:              boolean;
    mainCategoryView:           boolean;
    myCashView:                 boolean;
    newProducts:                NewProducts;
    featureList:                FeatureList[];
    rewardPointsCount:          string;
    locationOutletClosed:       boolean;
    editSubscriptionView:       boolean;
    orderMode:                  boolean;
    singleLineMainCategoryFlag: boolean;
    listPopMessage:             ListPopMessage;
    rewardView:                 boolean;
    deliveryStatus:             DeliveryStatus;
    deliveryBoyMobileView:      boolean;
    walletPaymentEnabled:       boolean;
    languageOption:             LanguageOption;
    multiAddressView:           boolean;
    repeatMenuView:             boolean;
    orderTrackingView:          boolean;
    deliverySlotList:           DeliverySlot[];
    offerView:                  boolean;
    postpaidView:               boolean;
    singleProductView:          boolean;
    sliderView:                 boolean;
    signUpBonus:                boolean;
    prescriptionView:           boolean;
    multiLocationView:          boolean;
    termsAndConditions:         string;
    cartInstaCount:             string;
    singleLineProductFlag:      boolean;
    mainCategoryListView:       boolean;
    appTheme:                   AppTheme;
    filterView:                 boolean;
    bonusDeliveryId:            null;
    productDeliveryCount:       number;
    holidaysList:               HolidaysList[];
    ResheduleView:              boolean;
    futureProductView:          boolean;
    titleBrandView:             boolean;
    futureProductList:          FutureProductList[];
    topSellingProducts:         TopSellingProducts;
    specialOfferList:           SpecialOfferList[];
    isUserAddressAssigned:      boolean;
    newProductsView:            boolean;
    subCategoryView:            boolean;
    cartCount:                  string;
    multipleView:               boolean;
    taxView:                    boolean;
    weeklyMenuView:             boolean;
    privacyPolicyUrl:           string;
    singleLineSubCategoryFlag:  boolean;
    lastLoginTime:              Date;
    sliderList:                 SliderList[];
    productCategoryList:        ProductCategoryList[];
    isLocation:                 boolean;
    singleView:                 boolean;
}

export interface AppTheme {
    appThemesId:              number;
    appThemesName:            string;
    appThemesDescription:     string;
    appThemesType:            string;
    appSubmitButton:          string;
    appCancelButton:          string;
    appPrimaryColor:          string;
    appSecondaryColor:        string;
    appColorAccent:           string;
    appRedColor:              string;
    appWhiteColor:            string;
    appBlackColor:            string;
    appBlackTransparentColor: string;
    appBgm:                   string;
    appColorDialogTrans:      string;
    appColorHint:             string;
    appColorGray:             string;
    appColorOrange:           string;
    appColorDimInProduct:     string;
    appColorPrimaryDark:      string;
    appColorYellow:           string;
    appColorButtonShape:      string;
    appColorButtons:          string;
    appColorBackground:       string;
    appBadgeTextColor:        string;
    appHomeToolIcons:         string;
    appWhiteAndColorText:     string;
    appBlackAndColorText:     string;
    appPrimaryAndColorIcon:   string;
    appThemeEnabled:          boolean;
    appThemeSelected:         boolean;
    appThemesLocationId:      number;
    appThemesCreatedAt:       Date;
    appThemesUpdatedAt:       Date;
}

export interface DeliverySlot {
    deliverySlotId:                  number;
    deliverySlotDeliveryName:        string;
    deliverySlotStartHrs:            number;
    deliverySlotEndHrs:              number;
    deliverySlotCutOff:              number;
    deliverySlotOrderEnd:            number;
    deliverySlotDescription:         string;
    deliverySlotEnabled:             boolean;
    deliverySlotSubscriptionEnabled: boolean;
    deliverySlotProductEnabled:      boolean;
    deliverySlotViewEnabled:         boolean;
    deliverySlotLocationId:          number;
    deliverySlotOrderIndex:          number;
    deliverySlotStartMins:           number;
    deliverySlotEndMins:             number;
    deliverySlotCutOffMins:          number;
    deliverySlotContentId:           null;
    deliverySlotCreatedAt:           Date;
    deliverySlotUpdatedAt:           Date;
    deliverySlotStockQuantity:       number;
    deliverySlotDeliveryEnabled:     boolean;
    deliverySlotDeliveryListHrs:     number;
    deliverySlotMessage:             string;
    deliverySlotActiveStatus:        boolean;
    deliverySlotInActiveView:        boolean;
    deliverySlotValidationMsg:       null;
    deliverable:                     boolean;
}

export interface DeliverySlotListMap {
    deliverySlot: DeliverySlot[];
    startDate:    string;
}

export interface DeliveryStatus {
    deliverySlot:       string;
    subscriptionStatus: SubscriptionStatus[];
    productStatus:      any[];
    deliveryDate:       string;
    bonusProductList:   any[];
}

export interface SubscriptionStatus {
    id:                     number;
    day:                    number;
    month:                  number;
    year:                   number;
    date:                   string;
    subcriptionType:        string;
    actualDeliveryQuantity: string;
    quantity:               string;
    milkTypeID:             number;
    milkPrice:              string;
    taxPercentage:          string;
    milkType:               string;
    milkShortName:          string;
    productMetric:          Metric;
    productNetWeight:       string;
    status:                 string;
    reason:                 null;
    paymentStatus:          string;
    createdAt:              Date;
    updatedAt:              Date;
    subscriptionsID:        number;
    usersID:                number;
    deliveryboyID:          number;
    deliveredTime:          null;
    deliverySlot:           string;
    deliveryPackStatus:     null;
    locationId:             number;
    enabled:                boolean;
    edited:                 boolean;
}

export enum Metric {
    Gm = "gm",
    Kg = "Kg",
    Litre = "Litre",
    MetricLitre = "litre",
    Ml = "ml",
    NOS = "Nos",
}

export interface FeatureList {
    featureId:           number;
    featureName:         string;
    featureDescription:  string;
    featureIsEnabled:    boolean;
    locationId:          number;
    featureImage:        string;
    featureImageUrl:     string;
    featureImageWeb:     string;
    featureImageWebUrl:  string;
    featureCategoryId:   number;
    featureCategoryName: string;
    featureOrderIndex:   number;
}

export interface FutureProductList {
    id:                               number;
    locationID:                       number;
    productCategoryId:                number;
    productCategoryName:              string;
    name:                             string;
    shortName:                        string;
    metric:                           Metric;
    netWeight:                        string;
    price:                            string;
    mrpPrice:                         string;
    stockQuantity:                    number;
    stockMinQuantity:                 number;
    taxPercentage:                    string;
    minQuantity:                      number;
    maxQuantity:                      number;
    maxDaysAllow:                     number;
    productMaxDaysAllow:              number;
    imageURL:                         string;
    description:                      string;
    postpaidPrice:                    string;
    prepaidPrice:                     string;
    postpaidMinQuantity:              number;
    prepaidMinQuantity:               number;
    postpaidMaxQuantity:              number;
    prepaidMaxQuantity:               number;
    productOrderIndex:                number;
    createdAt:                        Date;
    updatedAt:                        Date;
    productCommAmount:                number;
    productTaxCode:                   null | string;
    productReturnMode:                ProductReturnMode;
    productReturnableComp:            null;
    productCompVariant:               null;
    productDeliverySlot:              string;
    productCategoryNameArr:           null;
    productCategoryIdArr:             null;
    productSubscriptionMinLimit:      number;
    productSubscriptionEditMaxLimit:  number;
    productVendorId:                  null;
    productStockId:                   null;
    productTaxEnabled:                boolean;
    productMetaDescription:           null;
    productTitle:                     null;
    productBottleReturnEnabled:       boolean;
    productDaysAllowed:               null;
    productDatesAllowed:              null;
    productDiscountPercentageEnabled: boolean;
    productDiscountPercentage:        string;
    productType:                      ProductType | null;
    productPostpaidMaxDaysAllow:      number;
    productVariationEnabled:          boolean;
    productMetaUrl:                   null;
    productViewEnabled:               boolean;
    productLabel:                     string;
    productBarCode:                   string;
    productPreparationTime:           string;
    productPrescriptionEnabled:       boolean;
    productDatesSalesDays:            string;
    productVariationList:             null;
    productInfo:                      null;
    productInfoEnabled:               boolean;
    productSubInfoEnabled:            boolean;
    productBatchNo:                   null;
    productExpiryDate:                null;
    productManufactureDate:           null;
    productFutureEnabled:             boolean;
    productLikesCount:                number;
    productInstaStockQuantity:        number;
    productAddonsEnabled:             boolean;
    productLikeFlag:                  boolean;
    productDatesAllowedArr:           any[];
    productSeasonalEnabled:           boolean;
    enabled:                          boolean;
    enableForSubscription:            boolean;
    postpaidEnabled:                  boolean;
    prepaidEnabled:                   boolean;
    productMetaHeader:                null;
    bonusEnabled:                     boolean;
    newEnabled:                       boolean;
    topSellingEnabled:                boolean;
}

export enum ProductReturnMode {
    Both = "Both",
    Refund = "Refund",
}

export enum ProductType {
    LessThanRs300 = "Less than Rs 300",
    Rated4 = "Rated 4+",
    Rs300Rs500 = "Rs 300 - Rs 500",
}

export interface HolidaysList {
    holidayMasterId:          number;
    holidayMasterName:        string;
    holidayMasterDescription: string;
    holidayMasterDate:        string;
    holidayMasterDay:         string;
    holidayMasterEnabled:     boolean;
    holidayMasterLocationId:  number;
    holidayMasterCreatedAt:   Date;
    holidayMasterUpdatedAt:   Date;
}

export interface LanguageOption {
    languageOptionId:          number;
    languageOptionName:        string;
    languageOptionCode:        string;
    languageOptionImgUrl:      LanguageOptionImgURL;
    languageOptionDescription: string;
    languageOptionEnabled:     boolean;
    languageOptionSelected:    boolean;
    languageOptionLocationId:  number;
    languageOptionCreatedAt:   Date;
    languageOptionUpdatedAt:   Date;
}

export enum LanguageOptionImgURL {
    Na = "NA",
    The500Ml = "500ml",
}

export interface ListPopMessage {
    "test name": Home;
    home:        Home;
}

export interface Home {
    id:          number;
    name:        string;
    content:     string;
    location:    string;
    url:         null | string;
    is_validate: boolean;
    img:         string;
    created_at:  Date;
    updated_at:  Date;
}

export interface MainCategoryList {
    productMainCategoryId:                  number;
    productMainCategoryName:                string;
    productMainCategoryImageUrl:            null | string;
    productMainCategoryWebImageUrl:         null | string;
    productMainCategoryIsEnabled:           boolean;
    productMainCategorySubscriptionEnabled: boolean;
    productMainCategoryProductEnabled:      boolean;
    productMainCategoryDescription:         string;
    productMainCategoryLocationId:          string;
    productMainCategoryOrderIndex:          number;
    productMainCategoryContentId:           number;
    productMainCategoryRegionalName:        null;
    productMainCategoryNationalName:        null;
    productMainCategoryDescViewEnabled:     boolean;
    productMainCategoryCreatedAt:           Date | null;
    productMainCategoryUpdatedAt:           Date | null;
}

export interface NewProducts {
    newProductCatId: number;
    newProductsList: ProductsList[];
}

export interface ProductsList {
    id:                               number;
    locationID:                       number;
    productCategoryId:                number;
    productCategoryName:              string;
    name:                             string;
    shortName:                        string;
    metric:                           Metric;
    netWeight:                        string;
    price:                            string;
    mrpPrice:                         string;
    stockQuantity:                    number;
    stockMinQuantity:                 number;
    taxPercentage:                    string;
    minQuantity:                      number;
    maxQuantity:                      number;
    maxDaysAllow:                     number;
    productMaxDaysAllow:              number;
    imageURL:                         null | string;
    description:                      string;
    postpaidPrice:                    string;
    prepaidPrice:                     string;
    postpaidMinQuantity:              number;
    prepaidMinQuantity:               number;
    postpaidMaxQuantity:              number;
    prepaidMaxQuantity:               number;
    productOrderIndex:                number;
    createdAt:                        Date;
    updatedAt:                        Date;
    productCategoryImageUrl:          null | string;
    productCommAmount:                number;
    productTaxCode:                   null | string;
    productReturnMode:                ProductReturnMode;
    productReturnableComp:            ProductReturnableComp | null;
    productCompVariant:               LanguageOptionImgURL | null;
    productDeliverySlot:              string;
    productDaysAllowed:               null | string;
    productDatesAllowed:              null | string;
    productDatesAllowedArr:           any[];
    productSeasonalEnabled:           boolean;
    productInfoEnabled:               boolean;
    productType:                      ProductType | null;
    productPostpaidMaxDaysAllow:      number;
    productVariationEnabled:          boolean;
    productVariationList:             null;
    userFavourite:                    boolean;
    productDatesSalesDays:            string;
    instaStockQuantity:               number;
    productDiscountPercentageEnabled: boolean;
    productDiscount:                  null | string;
    enabled:                          boolean;
    enableForSubscription:            boolean;
    postpaidEnabled:                  boolean;
    prepaidEnabled:                   boolean;
    bonusEnabled:                     boolean;
    newEnabled:                       boolean;
    topSellingEnabled:                boolean;
    todaySpecialEnabled:              boolean;
}

export enum ProductReturnableComp {
    Bottle = "Bottle",
    Na = "NA",
}

export interface ProductCategoryList {
    productCategoryId:                  number;
    productMainCategoryId:              number;
    productCategoryName:                string;
    productMainCategoryName:            null | string;
    productCategoryImageUrl:            string;
    productCategoryImageWebUrl:         null;
    productCategoryIsEnabled:           boolean;
    productCategorySubscriptionEnabled: boolean;
    productCategoryProductEnabled:      boolean;
    productCategoryDescription:         string;
    productCategoryLocationId:          string;
    productCategoryEnabled:             boolean;
    productCategoryOrderIndex:          number;
    productCategoryPercentageEnabled:   boolean;
    productCategoryPercentage:          string;
    productCategoryExceptionEnabled:    boolean;
    productCategoryProductCount:        null;
    productCategoryContentId:           number;
}

export interface ServerTime {
    month:                string;
    hour:                 string;
    year:                 string;
    allowedEveningHour:   string;
    allowedHour:          string;
    allowedMinute:        string;
    day:                  string;
    allowedEveningMinute: string;
    minute:               string;
}

export interface SliderList {
    sliderId:                 number;
    sliderName:               string;
    sliderDescription:        string;
    sliderIsEnabled:          boolean;
    sliderLocationId:         number;
    sliderImageUrl:           string;
    sliderImageWebUrl:        string;
    sliderOrderIndex:         number;
    sliderCategoryId:         number;
    sliderCategoryName:       string;
    sliderCategoryMasterId:   number;
    sliderCategoryMasterName: null;
}

export interface SpecialOfferList {
    specialOfferId:          number;
    specialOfferName:        string;
    specialOfferDescription: string;
    specialOfferIsEnabled:   boolean;
    specialOfferLocationId:  number;
    specialOfferImageUrl:    string;
    specialOfferOrderIndex:  number;
}

export interface TopSellingProducts {
    topProductsList: ProductsList[];
    topProductCatId: number;
}

export interface VendorAdditionalInfoList {
    vendorAdditionalInfoId:          number;
    vendorAdditionalInfoName:        string;
    vendorAdditionalInfoDescription: string;
    vendorAdditionalInfoEnabled:     boolean;
    vendorAdditionalInfoLocationId:  number;
    vendorAdditionalInfoImageUrl:    string;
    vendorAdditionalInfoCategory:    string;
    vendorAdditionalInfoWebImageUrl: null | string;
}

// Converts JSON strings to/from your types
// and asserts the results of JSON.parse at runtime
export class Convert {
    public static toHomePageAPIModel(json: string): HomePageAPIModel {
        return cast(JSON.parse(json), r("HomePageAPIModel"));
    }

    public static homePageAPIModelToJson(value: HomePageAPIModel): string {
        return JSON.stringify(uncast(value, r("HomePageAPIModel")), null, 2);
    }
}

function invalidValue(typ: any, val: any, key: any, parent: any = ''): never {
    const prettyTyp = prettyTypeName(typ);
    const parentText = parent ? ` on ${parent}` : '';
    const keyText = key ? ` for key "${key}"` : '';
    throw Error(`Invalid value${keyText}${parentText}. Expected ${prettyTyp} but got ${JSON.stringify(val)}`);
}

function prettyTypeName(typ: any): string {
    if (Array.isArray(typ)) {
        if (typ.length === 2 && typ[0] === undefined) {
            return `an optional ${prettyTypeName(typ[1])}`;
        } else {
            return `one of [${typ.map(a => { return prettyTypeName(a); }).join(", ")}]`;
        }
    } else if (typeof typ === "object" && typ.literal !== undefined) {
        return typ.literal;
    } else {
        return typeof typ;
    }
}

function jsonToJSProps(typ: any): any {
    if (typ.jsonToJS === undefined) {
        const map: any = {};
        typ.props.forEach((p: any) => map[p.json] = { key: p.js, typ: p.typ });
        typ.jsonToJS = map;
    }
    return typ.jsonToJS;
}

function jsToJSONProps(typ: any): any {
    if (typ.jsToJSON === undefined) {
        const map: any = {};
        typ.props.forEach((p: any) => map[p.js] = { key: p.json, typ: p.typ });
        typ.jsToJSON = map;
    }
    return typ.jsToJSON;
}

function transform(val: any, typ: any, getProps: any, key: any = '', parent: any = ''): any {
    function transformPrimitive(typ: string, val: any): any {
        if (typeof typ === typeof val) return val;
        return invalidValue(typ, val, key, parent);
    }

    function transformUnion(typs: any[], val: any): any {
        // val must validate against one typ in typs
        const l = typs.length;
        for (let i = 0; i < l; i++) {
            const typ = typs[i];
            try {
                return transform(val, typ, getProps);
            } catch (_) {}
        }
        return invalidValue(typs, val, key, parent);
    }

    function transformEnum(cases: string[], val: any): any {
        if (cases.indexOf(val) !== -1) return val;
        return invalidValue(cases.map(a => { return l(a); }), val, key, parent);
    }

    function transformArray(typ: any, val: any): any {
        // val must be an array with no invalid elements
        if (!Array.isArray(val)) return invalidValue(l("array"), val, key, parent);
        return val.map(el => transform(el, typ, getProps));
    }

    function transformDate(val: any): any {
        if (val === null) {
            return null;
        }
        const d = new Date(val);
        if (isNaN(d.valueOf())) {
            return invalidValue(l("Date"), val, key, parent);
        }
        return d;
    }

    function transformObject(props: { [k: string]: any }, additional: any, val: any): any {
        if (val === null || typeof val !== "object" || Array.isArray(val)) {
            return invalidValue(l(ref || "object"), val, key, parent);
        }
        const result: any = {};
        Object.getOwnPropertyNames(props).forEach(key => {
            const prop = props[key];
            const v = Object.prototype.hasOwnProperty.call(val, key) ? val[key] : undefined;
            result[prop.key] = transform(v, prop.typ, getProps, key, ref);
        });
        Object.getOwnPropertyNames(val).forEach(key => {
            if (!Object.prototype.hasOwnProperty.call(props, key)) {
                result[key] = transform(val[key], additional, getProps, key, ref);
            }
        });
        return result;
    }

    if (typ === "any") return val;
    if (typ === null) {
        if (val === null) return val;
        return invalidValue(typ, val, key, parent);
    }
    if (typ === false) return invalidValue(typ, val, key, parent);
    let ref: any = undefined;
    while (typeof typ === "object" && typ.ref !== undefined) {
        ref = typ.ref;
        typ = typeMap[typ.ref];
    }
    if (Array.isArray(typ)) return transformEnum(typ, val);
    if (typeof typ === "object") {
        return typ.hasOwnProperty("unionMembers") ? transformUnion(typ.unionMembers, val)
            : (typeof typ === "object" && typ !== null && typ.hasOwnProperty("arrayItems"))    ? transformArray(typ.arrayItems, val)
            : typ.hasOwnProperty("props")         ? transformObject(getProps(typ), typ.additional, val)
            : invalidValue(typ, val, key, parent);
    }
    // Numbers can be parsed by Date but shouldn't be.
    if (typ === Date && typeof val !== "number") return transformDate(val);
    return transformPrimitive(typ, val);
}

function cast<T>(val: any, typ: any): T {
    return transform(val, typ, jsonToJSProps);
}

function uncast<T>(val: T, typ: any): any {
    return transform(val, typ, jsToJSONProps);
}

function l(typ: any) {
    return { literal: typ };
}

function a(typ: any) {
    return { arrayItems: typ };
}

function u(...typs: any[]) {
    return { unionMembers: typs };
}

function o(props: any[], additional: any) {
    return { props, additional };
}

function m(additional: any) {
    return { props: [], additional };
}

function r(name: string) {
    return { ref: name };
}

const typeMap: any = {
    "HomePageAPIModel": o([
        { json: "responsecode", js: "responsecode", typ: "" },
        { json: "message", js: "message", typ: "" },
        { json: "timestamp", js: "timestamp", typ: Date },
        { json: "response", js: "response", typ: r("Response") },
    ], false),
    "Response": o([
        { json: "FeaturedProductsView", js: "FeaturedProductsView", typ: true },
        { json: "pickUpView", js: "pickUpView", typ: true },
        { json: "bonusView", js: "bonusView", typ: true },
        { json: "isPlayStoreRatingEnabled", js: "isPlayStoreRatingEnabled", typ: true },
        { json: "locationOutletMessage", js: "locationOutletMessage", typ: "" },
        { json: "vendorAdditionalInfoList", js: "vendorAdditionalInfoList", typ: a(r("VendorAdditionalInfoList")) },
        { json: "remainingCount", js: "remainingCount", typ: 0 },
        { json: "feedback", js: "feedback", typ: true },
        { json: "instaView", js: "instaView", typ: true },
        { json: "userPinSet", js: "userPinSet", typ: true },
        { json: "pdfView", js: "pdfView", typ: true },
        { json: "cartGroceryCount", js: "cartGroceryCount", typ: "" },
        { json: "bottleReturnEnabled", js: "bottleReturnEnabled", typ: true },
        { json: "howToUserVideoUrl", js: "howToUserVideoUrl", typ: "" },
        { json: "deliverySlotListMap", js: "deliverySlotListMap", typ: r("DeliverySlotListMap") },
        { json: "userSession", js: "userSession", typ: null },
        { json: "serverTime", js: "serverTime", typ: r("ServerTime") },
        { json: "multiLanguageView", js: "multiLanguageView", typ: true },
        { json: "collectedCount", js: "collectedCount", typ: 0 },
        { json: "subscriptionView", js: "subscriptionView", typ: true },
        { json: "mainCategoryList", js: "mainCategoryList", typ: a(r("MainCategoryList")) },
        { json: "topProductsView", js: "topProductsView", typ: true },
        { json: "videoBlogView", js: "videoBlogView", typ: true },
        { json: "mainCategoryView", js: "mainCategoryView", typ: true },
        { json: "myCashView", js: "myCashView", typ: true },
        { json: "newProducts", js: "newProducts", typ: r("NewProducts") },
        { json: "featureList", js: "featureList", typ: a(r("FeatureList")) },
        { json: "rewardPointsCount", js: "rewardPointsCount", typ: "" },
        { json: "locationOutletClosed", js: "locationOutletClosed", typ: true },
        { json: "editSubscriptionView", js: "editSubscriptionView", typ: true },
        { json: "orderMode", js: "orderMode", typ: true },
        { json: "singleLineMainCategoryFlag", js: "singleLineMainCategoryFlag", typ: true },
        { json: "listPopMessage", js: "listPopMessage", typ: r("ListPopMessage") },
        { json: "rewardView", js: "rewardView", typ: true },
        { json: "deliveryStatus", js: "deliveryStatus", typ: r("DeliveryStatus") },
        { json: "deliveryBoyMobileView", js: "deliveryBoyMobileView", typ: true },
        { json: "walletPaymentEnabled", js: "walletPaymentEnabled", typ: true },
        { json: "languageOption", js: "languageOption", typ: r("LanguageOption") },
        { json: "multiAddressView", js: "multiAddressView", typ: true },
        { json: "repeatMenuView", js: "repeatMenuView", typ: true },
        { json: "orderTrackingView", js: "orderTrackingView", typ: true },
        { json: "deliverySlotList", js: "deliverySlotList", typ: a(r("DeliverySlot")) },
        { json: "offerView", js: "offerView", typ: true },
        { json: "postpaidView", js: "postpaidView", typ: true },
        { json: "singleProductView", js: "singleProductView", typ: true },
        { json: "sliderView", js: "sliderView", typ: true },
        { json: "signUpBonus", js: "signUpBonus", typ: true },
        { json: "prescriptionView", js: "prescriptionView", typ: true },
        { json: "multiLocationView", js: "multiLocationView", typ: true },
        { json: "termsAndConditions", js: "termsAndConditions", typ: "" },
        { json: "cartInstaCount", js: "cartInstaCount", typ: "" },
        { json: "singleLineProductFlag", js: "singleLineProductFlag", typ: true },
        { json: "mainCategoryListView", js: "mainCategoryListView", typ: true },
        { json: "appTheme", js: "appTheme", typ: r("AppTheme") },
        { json: "filterView", js: "filterView", typ: true },
        { json: "bonusDeliveryId", js: "bonusDeliveryId", typ: null },
        { json: "productDeliveryCount", js: "productDeliveryCount", typ: 0 },
        { json: "holidaysList", js: "holidaysList", typ: a(r("HolidaysList")) },
        { json: "ResheduleView", js: "ResheduleView", typ: true },
        { json: "futureProductView", js: "futureProductView", typ: true },
        { json: "titleBrandView", js: "titleBrandView", typ: true },
        { json: "futureProductList", js: "futureProductList", typ: a(r("FutureProductList")) },
        { json: "topSellingProducts", js: "topSellingProducts", typ: r("TopSellingProducts") },
        { json: "specialOfferList", js: "specialOfferList", typ: a(r("SpecialOfferList")) },
        { json: "isUserAddressAssigned", js: "isUserAddressAssigned", typ: true },
        { json: "newProductsView", js: "newProductsView", typ: true },
        { json: "subCategoryView", js: "subCategoryView", typ: true },
        { json: "cartCount", js: "cartCount", typ: "" },
        { json: "multipleView", js: "multipleView", typ: true },
        { json: "taxView", js: "taxView", typ: true },
        { json: "weeklyMenuView", js: "weeklyMenuView", typ: true },
        { json: "privacyPolicyUrl", js: "privacyPolicyUrl", typ: "" },
        { json: "singleLineSubCategoryFlag", js: "singleLineSubCategoryFlag", typ: true },
        { json: "lastLoginTime", js: "lastLoginTime", typ: Date },
        { json: "sliderList", js: "sliderList", typ: a(r("SliderList")) },
        { json: "productCategoryList", js: "productCategoryList", typ: a(r("ProductCategoryList")) },
        { json: "isLocation", js: "isLocation", typ: true },
        { json: "singleView", js: "singleView", typ: true },
    ], false),
    "AppTheme": o([
        { json: "appThemesId", js: "appThemesId", typ: 0 },
        { json: "appThemesName", js: "appThemesName", typ: "" },
        { json: "appThemesDescription", js: "appThemesDescription", typ: "" },
        { json: "appThemesType", js: "appThemesType", typ: "" },
        { json: "appSubmitButton", js: "appSubmitButton", typ: "" },
        { json: "appCancelButton", js: "appCancelButton", typ: "" },
        { json: "appPrimaryColor", js: "appPrimaryColor", typ: "" },
        { json: "appSecondaryColor", js: "appSecondaryColor", typ: "" },
        { json: "appColorAccent", js: "appColorAccent", typ: "" },
        { json: "appRedColor", js: "appRedColor", typ: "" },
        { json: "appWhiteColor", js: "appWhiteColor", typ: "" },
        { json: "appBlackColor", js: "appBlackColor", typ: "" },
        { json: "appBlackTransparentColor", js: "appBlackTransparentColor", typ: "" },
        { json: "appBgm", js: "appBgm", typ: "" },
        { json: "appColorDialogTrans", js: "appColorDialogTrans", typ: "" },
        { json: "appColorHint", js: "appColorHint", typ: "" },
        { json: "appColorGray", js: "appColorGray", typ: "" },
        { json: "appColorOrange", js: "appColorOrange", typ: "" },
        { json: "appColorDimInProduct", js: "appColorDimInProduct", typ: "" },
        { json: "appColorPrimaryDark", js: "appColorPrimaryDark", typ: "" },
        { json: "appColorYellow", js: "appColorYellow", typ: "" },
        { json: "appColorButtonShape", js: "appColorButtonShape", typ: "" },
        { json: "appColorButtons", js: "appColorButtons", typ: "" },
        { json: "appColorBackground", js: "appColorBackground", typ: "" },
        { json: "appBadgeTextColor", js: "appBadgeTextColor", typ: "" },
        { json: "appHomeToolIcons", js: "appHomeToolIcons", typ: "" },
        { json: "appWhiteAndColorText", js: "appWhiteAndColorText", typ: "" },
        { json: "appBlackAndColorText", js: "appBlackAndColorText", typ: "" },
        { json: "appPrimaryAndColorIcon", js: "appPrimaryAndColorIcon", typ: "" },
        { json: "appThemeEnabled", js: "appThemeEnabled", typ: true },
        { json: "appThemeSelected", js: "appThemeSelected", typ: true },
        { json: "appThemesLocationId", js: "appThemesLocationId", typ: 0 },
        { json: "appThemesCreatedAt", js: "appThemesCreatedAt", typ: Date },
        { json: "appThemesUpdatedAt", js: "appThemesUpdatedAt", typ: Date },
    ], false),
    "DeliverySlot": o([
        { json: "deliverySlotId", js: "deliverySlotId", typ: 0 },
        { json: "deliverySlotDeliveryName", js: "deliverySlotDeliveryName", typ: "" },
        { json: "deliverySlotStartHrs", js: "deliverySlotStartHrs", typ: 0 },
        { json: "deliverySlotEndHrs", js: "deliverySlotEndHrs", typ: 0 },
        { json: "deliverySlotCutOff", js: "deliverySlotCutOff", typ: 0 },
        { json: "deliverySlotOrderEnd", js: "deliverySlotOrderEnd", typ: 0 },
        { json: "deliverySlotDescription", js: "deliverySlotDescription", typ: "" },
        { json: "deliverySlotEnabled", js: "deliverySlotEnabled", typ: true },
        { json: "deliverySlotSubscriptionEnabled", js: "deliverySlotSubscriptionEnabled", typ: true },
        { json: "deliverySlotProductEnabled", js: "deliverySlotProductEnabled", typ: true },
        { json: "deliverySlotViewEnabled", js: "deliverySlotViewEnabled", typ: true },
        { json: "deliverySlotLocationId", js: "deliverySlotLocationId", typ: 0 },
        { json: "deliverySlotOrderIndex", js: "deliverySlotOrderIndex", typ: 0 },
        { json: "deliverySlotStartMins", js: "deliverySlotStartMins", typ: 0 },
        { json: "deliverySlotEndMins", js: "deliverySlotEndMins", typ: 0 },
        { json: "deliverySlotCutOffMins", js: "deliverySlotCutOffMins", typ: 0 },
        { json: "deliverySlotContentId", js: "deliverySlotContentId", typ: null },
        { json: "deliverySlotCreatedAt", js: "deliverySlotCreatedAt", typ: Date },
        { json: "deliverySlotUpdatedAt", js: "deliverySlotUpdatedAt", typ: Date },
        { json: "deliverySlotStockQuantity", js: "deliverySlotStockQuantity", typ: 0 },
        { json: "deliverySlotDeliveryEnabled", js: "deliverySlotDeliveryEnabled", typ: true },
        { json: "deliverySlotDeliveryListHrs", js: "deliverySlotDeliveryListHrs", typ: 0 },
        { json: "deliverySlotMessage", js: "deliverySlotMessage", typ: "" },
        { json: "deliverySlotActiveStatus", js: "deliverySlotActiveStatus", typ: true },
        { json: "deliverySlotInActiveView", js: "deliverySlotInActiveView", typ: true },
        { json: "deliverySlotValidationMsg", js: "deliverySlotValidationMsg", typ: null },
        { json: "deliverable", js: "deliverable", typ: true },
    ], false),
    "DeliverySlotListMap": o([
        { json: "deliverySlot", js: "deliverySlot", typ: a(r("DeliverySlot")) },
        { json: "startDate", js: "startDate", typ: "" },
    ], false),
    "DeliveryStatus": o([
        { json: "deliverySlot", js: "deliverySlot", typ: "" },
        { json: "subscriptionStatus", js: "subscriptionStatus", typ: a(r("SubscriptionStatus")) },
        { json: "productStatus", js: "productStatus", typ: a("any") },
        { json: "deliveryDate", js: "deliveryDate", typ: "" },
        { json: "bonusProductList", js: "bonusProductList", typ: a("any") },
    ], false),
    "SubscriptionStatus": o([
        { json: "id", js: "id", typ: 0 },
        { json: "day", js: "day", typ: 0 },
        { json: "month", js: "month", typ: 0 },
        { json: "year", js: "year", typ: 0 },
        { json: "date", js: "date", typ: "" },
        { json: "subcriptionType", js: "subcriptionType", typ: "" },
        { json: "actualDeliveryQuantity", js: "actualDeliveryQuantity", typ: "" },
        { json: "quantity", js: "quantity", typ: "" },
        { json: "milkTypeID", js: "milkTypeID", typ: 0 },
        { json: "milkPrice", js: "milkPrice", typ: "" },
        { json: "taxPercentage", js: "taxPercentage", typ: "" },
        { json: "milkType", js: "milkType", typ: "" },
        { json: "milkShortName", js: "milkShortName", typ: "" },
        { json: "productMetric", js: "productMetric", typ: r("Metric") },
        { json: "productNetWeight", js: "productNetWeight", typ: "" },
        { json: "status", js: "status", typ: "" },
        { json: "reason", js: "reason", typ: null },
        { json: "paymentStatus", js: "paymentStatus", typ: "" },
        { json: "createdAt", js: "createdAt", typ: Date },
        { json: "updatedAt", js: "updatedAt", typ: Date },
        { json: "subscriptionsID", js: "subscriptionsID", typ: 0 },
        { json: "usersID", js: "usersID", typ: 0 },
        { json: "deliveryboyID", js: "deliveryboyID", typ: 0 },
        { json: "deliveredTime", js: "deliveredTime", typ: null },
        { json: "deliverySlot", js: "deliverySlot", typ: "" },
        { json: "deliveryPackStatus", js: "deliveryPackStatus", typ: null },
        { json: "locationId", js: "locationId", typ: 0 },
        { json: "enabled", js: "enabled", typ: true },
        { json: "edited", js: "edited", typ: true },
    ], false),
    "FeatureList": o([
        { json: "featureId", js: "featureId", typ: 0 },
        { json: "featureName", js: "featureName", typ: "" },
        { json: "featureDescription", js: "featureDescription", typ: "" },
        { json: "featureIsEnabled", js: "featureIsEnabled", typ: true },
        { json: "locationId", js: "locationId", typ: 0 },
        { json: "featureImage", js: "featureImage", typ: "" },
        { json: "featureImageUrl", js: "featureImageUrl", typ: "" },
        { json: "featureImageWeb", js: "featureImageWeb", typ: "" },
        { json: "featureImageWebUrl", js: "featureImageWebUrl", typ: "" },
        { json: "featureCategoryId", js: "featureCategoryId", typ: 0 },
        { json: "featureCategoryName", js: "featureCategoryName", typ: "" },
        { json: "featureOrderIndex", js: "featureOrderIndex", typ: 0 },
    ], false),
    "FutureProductList": o([
        { json: "id", js: "id", typ: 0 },
        { json: "locationID", js: "locationID", typ: 0 },
        { json: "productCategoryId", js: "productCategoryId", typ: 0 },
        { json: "productCategoryName", js: "productCategoryName", typ: "" },
        { json: "name", js: "name", typ: "" },
        { json: "shortName", js: "shortName", typ: "" },
        { json: "metric", js: "metric", typ: r("Metric") },
        { json: "netWeight", js: "netWeight", typ: "" },
        { json: "price", js: "price", typ: "" },
        { json: "mrpPrice", js: "mrpPrice", typ: "" },
        { json: "stockQuantity", js: "stockQuantity", typ: 0 },
        { json: "stockMinQuantity", js: "stockMinQuantity", typ: 0 },
        { json: "taxPercentage", js: "taxPercentage", typ: "" },
        { json: "minQuantity", js: "minQuantity", typ: 0 },
        { json: "maxQuantity", js: "maxQuantity", typ: 0 },
        { json: "maxDaysAllow", js: "maxDaysAllow", typ: 0 },
        { json: "productMaxDaysAllow", js: "productMaxDaysAllow", typ: 0 },
        { json: "imageURL", js: "imageURL", typ: "" },
        { json: "description", js: "description", typ: "" },
        { json: "postpaidPrice", js: "postpaidPrice", typ: "" },
        { json: "prepaidPrice", js: "prepaidPrice", typ: "" },
        { json: "postpaidMinQuantity", js: "postpaidMinQuantity", typ: 0 },
        { json: "prepaidMinQuantity", js: "prepaidMinQuantity", typ: 0 },
        { json: "postpaidMaxQuantity", js: "postpaidMaxQuantity", typ: 0 },
        { json: "prepaidMaxQuantity", js: "prepaidMaxQuantity", typ: 0 },
        { json: "productOrderIndex", js: "productOrderIndex", typ: 0 },
        { json: "createdAt", js: "createdAt", typ: Date },
        { json: "updatedAt", js: "updatedAt", typ: Date },
        { json: "productCommAmount", js: "productCommAmount", typ: 0 },
        { json: "productTaxCode", js: "productTaxCode", typ: u(null, "") },
        { json: "productReturnMode", js: "productReturnMode", typ: r("ProductReturnMode") },
        { json: "productReturnableComp", js: "productReturnableComp", typ: null },
        { json: "productCompVariant", js: "productCompVariant", typ: null },
        { json: "productDeliverySlot", js: "productDeliverySlot", typ: "" },
        { json: "productCategoryNameArr", js: "productCategoryNameArr", typ: null },
        { json: "productCategoryIdArr", js: "productCategoryIdArr", typ: null },
        { json: "productSubscriptionMinLimit", js: "productSubscriptionMinLimit", typ: 0 },
        { json: "productSubscriptionEditMaxLimit", js: "productSubscriptionEditMaxLimit", typ: 0 },
        { json: "productVendorId", js: "productVendorId", typ: null },
        { json: "productStockId", js: "productStockId", typ: null },
        { json: "productTaxEnabled", js: "productTaxEnabled", typ: true },
        { json: "productMetaDescription", js: "productMetaDescription", typ: null },
        { json: "productTitle", js: "productTitle", typ: null },
        { json: "productBottleReturnEnabled", js: "productBottleReturnEnabled", typ: true },
        { json: "productDaysAllowed", js: "productDaysAllowed", typ: null },
        { json: "productDatesAllowed", js: "productDatesAllowed", typ: null },
        { json: "productDiscountPercentageEnabled", js: "productDiscountPercentageEnabled", typ: true },
        { json: "productDiscountPercentage", js: "productDiscountPercentage", typ: "" },
        { json: "productType", js: "productType", typ: u(r("ProductType"), null) },
        { json: "productPostpaidMaxDaysAllow", js: "productPostpaidMaxDaysAllow", typ: 0 },
        { json: "productVariationEnabled", js: "productVariationEnabled", typ: true },
        { json: "productMetaUrl", js: "productMetaUrl", typ: null },
        { json: "productViewEnabled", js: "productViewEnabled", typ: true },
        { json: "productLabel", js: "productLabel", typ: "" },
        { json: "productBarCode", js: "productBarCode", typ: "" },
        { json: "productPreparationTime", js: "productPreparationTime", typ: "" },
        { json: "productPrescriptionEnabled", js: "productPrescriptionEnabled", typ: true },
        { json: "productDatesSalesDays", js: "productDatesSalesDays", typ: "" },
        { json: "productVariationList", js: "productVariationList", typ: null },
        { json: "productInfo", js: "productInfo", typ: null },
        { json: "productInfoEnabled", js: "productInfoEnabled", typ: true },
        { json: "productSubInfoEnabled", js: "productSubInfoEnabled", typ: true },
        { json: "productBatchNo", js: "productBatchNo", typ: null },
        { json: "productExpiryDate", js: "productExpiryDate", typ: null },
        { json: "productManufactureDate", js: "productManufactureDate", typ: null },
        { json: "productFutureEnabled", js: "productFutureEnabled", typ: true },
        { json: "productLikesCount", js: "productLikesCount", typ: 0 },
        { json: "productInstaStockQuantity", js: "productInstaStockQuantity", typ: 0 },
        { json: "productAddonsEnabled", js: "productAddonsEnabled", typ: true },
        { json: "productLikeFlag", js: "productLikeFlag", typ: true },
        { json: "productDatesAllowedArr", js: "productDatesAllowedArr", typ: a("any") },
        { json: "productSeasonalEnabled", js: "productSeasonalEnabled", typ: true },
        { json: "enabled", js: "enabled", typ: true },
        { json: "enableForSubscription", js: "enableForSubscription", typ: true },
        { json: "postpaidEnabled", js: "postpaidEnabled", typ: true },
        { json: "prepaidEnabled", js: "prepaidEnabled", typ: true },
        { json: "productMetaHeader", js: "productMetaHeader", typ: null },
        { json: "bonusEnabled", js: "bonusEnabled", typ: true },
        { json: "newEnabled", js: "newEnabled", typ: true },
        { json: "topSellingEnabled", js: "topSellingEnabled", typ: true },
    ], false),
    "HolidaysList": o([
        { json: "holidayMasterId", js: "holidayMasterId", typ: 0 },
        { json: "holidayMasterName", js: "holidayMasterName", typ: "" },
        { json: "holidayMasterDescription", js: "holidayMasterDescription", typ: "" },
        { json: "holidayMasterDate", js: "holidayMasterDate", typ: "" },
        { json: "holidayMasterDay", js: "holidayMasterDay", typ: "" },
        { json: "holidayMasterEnabled", js: "holidayMasterEnabled", typ: true },
        { json: "holidayMasterLocationId", js: "holidayMasterLocationId", typ: 0 },
        { json: "holidayMasterCreatedAt", js: "holidayMasterCreatedAt", typ: Date },
        { json: "holidayMasterUpdatedAt", js: "holidayMasterUpdatedAt", typ: Date },
    ], false),
    "LanguageOption": o([
        { json: "languageOptionId", js: "languageOptionId", typ: 0 },
        { json: "languageOptionName", js: "languageOptionName", typ: "" },
        { json: "languageOptionCode", js: "languageOptionCode", typ: "" },
        { json: "languageOptionImgUrl", js: "languageOptionImgUrl", typ: r("LanguageOptionImgURL") },
        { json: "languageOptionDescription", js: "languageOptionDescription", typ: "" },
        { json: "languageOptionEnabled", js: "languageOptionEnabled", typ: true },
        { json: "languageOptionSelected", js: "languageOptionSelected", typ: true },
        { json: "languageOptionLocationId", js: "languageOptionLocationId", typ: 0 },
        { json: "languageOptionCreatedAt", js: "languageOptionCreatedAt", typ: Date },
        { json: "languageOptionUpdatedAt", js: "languageOptionUpdatedAt", typ: Date },
    ], false),
    "ListPopMessage": o([
        { json: "test name", js: "test name", typ: r("Home") },
        { json: "home", js: "home", typ: r("Home") },
    ], false),
    "Home": o([
        { json: "id", js: "id", typ: 0 },
        { json: "name", js: "name", typ: "" },
        { json: "content", js: "content", typ: "" },
        { json: "location", js: "location", typ: "" },
        { json: "url", js: "url", typ: u(null, "") },
        { json: "is_validate", js: "is_validate", typ: true },
        { json: "img", js: "img", typ: "" },
        { json: "created_at", js: "created_at", typ: Date },
        { json: "updated_at", js: "updated_at", typ: Date },
    ], false),
    "MainCategoryList": o([
        { json: "productMainCategoryId", js: "productMainCategoryId", typ: 0 },
        { json: "productMainCategoryName", js: "productMainCategoryName", typ: "" },
        { json: "productMainCategoryImageUrl", js: "productMainCategoryImageUrl", typ: u(null, "") },
        { json: "productMainCategoryWebImageUrl", js: "productMainCategoryWebImageUrl", typ: u(null, "") },
        { json: "productMainCategoryIsEnabled", js: "productMainCategoryIsEnabled", typ: true },
        { json: "productMainCategorySubscriptionEnabled", js: "productMainCategorySubscriptionEnabled", typ: true },
        { json: "productMainCategoryProductEnabled", js: "productMainCategoryProductEnabled", typ: true },
        { json: "productMainCategoryDescription", js: "productMainCategoryDescription", typ: "" },
        { json: "productMainCategoryLocationId", js: "productMainCategoryLocationId", typ: "" },
        { json: "productMainCategoryOrderIndex", js: "productMainCategoryOrderIndex", typ: 0 },
        { json: "productMainCategoryContentId", js: "productMainCategoryContentId", typ: 0 },
        { json: "productMainCategoryRegionalName", js: "productMainCategoryRegionalName", typ: null },
        { json: "productMainCategoryNationalName", js: "productMainCategoryNationalName", typ: null },
        { json: "productMainCategoryDescViewEnabled", js: "productMainCategoryDescViewEnabled", typ: true },
        { json: "productMainCategoryCreatedAt", js: "productMainCategoryCreatedAt", typ: u(Date, null) },
        { json: "productMainCategoryUpdatedAt", js: "productMainCategoryUpdatedAt", typ: u(Date, null) },
    ], false),
    "NewProducts": o([
        { json: "newProductCatId", js: "newProductCatId", typ: 0 },
        { json: "newProductsList", js: "newProductsList", typ: a(r("ProductsList")) },
    ], false),
    "ProductsList": o([
        { json: "id", js: "id", typ: 0 },
        { json: "locationID", js: "locationID", typ: 0 },
        { json: "productCategoryId", js: "productCategoryId", typ: 0 },
        { json: "productCategoryName", js: "productCategoryName", typ: "" },
        { json: "name", js: "name", typ: "" },
        { json: "shortName", js: "shortName", typ: "" },
        { json: "metric", js: "metric", typ: r("Metric") },
        { json: "netWeight", js: "netWeight", typ: "" },
        { json: "price", js: "price", typ: "" },
        { json: "mrpPrice", js: "mrpPrice", typ: "" },
        { json: "stockQuantity", js: "stockQuantity", typ: 0 },
        { json: "stockMinQuantity", js: "stockMinQuantity", typ: 0 },
        { json: "taxPercentage", js: "taxPercentage", typ: "" },
        { json: "minQuantity", js: "minQuantity", typ: 0 },
        { json: "maxQuantity", js: "maxQuantity", typ: 0 },
        { json: "maxDaysAllow", js: "maxDaysAllow", typ: 0 },
        { json: "productMaxDaysAllow", js: "productMaxDaysAllow", typ: 0 },
        { json: "imageURL", js: "imageURL", typ: u(null, "") },
        { json: "description", js: "description", typ: "" },
        { json: "postpaidPrice", js: "postpaidPrice", typ: "" },
        { json: "prepaidPrice", js: "prepaidPrice", typ: "" },
        { json: "postpaidMinQuantity", js: "postpaidMinQuantity", typ: 0 },
        { json: "prepaidMinQuantity", js: "prepaidMinQuantity", typ: 0 },
        { json: "postpaidMaxQuantity", js: "postpaidMaxQuantity", typ: 0 },
        { json: "prepaidMaxQuantity", js: "prepaidMaxQuantity", typ: 0 },
        { json: "productOrderIndex", js: "productOrderIndex", typ: 0 },
        { json: "createdAt", js: "createdAt", typ: Date },
        { json: "updatedAt", js: "updatedAt", typ: Date },
        { json: "productCategoryImageUrl", js: "productCategoryImageUrl", typ: u(null, "") },
        { json: "productCommAmount", js: "productCommAmount", typ: 0 },
        { json: "productTaxCode", js: "productTaxCode", typ: u(null, "") },
        { json: "productReturnMode", js: "productReturnMode", typ: r("ProductReturnMode") },
        { json: "productReturnableComp", js: "productReturnableComp", typ: u(r("ProductReturnableComp"), null) },
        { json: "productCompVariant", js: "productCompVariant", typ: u(r("LanguageOptionImgURL"), null) },
        { json: "productDeliverySlot", js: "productDeliverySlot", typ: "" },
        { json: "productDaysAllowed", js: "productDaysAllowed", typ: u(null, "") },
        { json: "productDatesAllowed", js: "productDatesAllowed", typ: u(null, "") },
        { json: "productDatesAllowedArr", js: "productDatesAllowedArr", typ: a("any") },
        { json: "productSeasonalEnabled", js: "productSeasonalEnabled", typ: true },
        { json: "productInfoEnabled", js: "productInfoEnabled", typ: true },
        { json: "productType", js: "productType", typ: u(r("ProductType"), null) },
        { json: "productPostpaidMaxDaysAllow", js: "productPostpaidMaxDaysAllow", typ: 0 },
        { json: "productVariationEnabled", js: "productVariationEnabled", typ: true },
        { json: "productVariationList", js: "productVariationList", typ: null },
        { json: "userFavourite", js: "userFavourite", typ: true },
        { json: "productDatesSalesDays", js: "productDatesSalesDays", typ: "" },
        { json: "instaStockQuantity", js: "instaStockQuantity", typ: 0 },
        { json: "productDiscountPercentageEnabled", js: "productDiscountPercentageEnabled", typ: true },
        { json: "productDiscount", js: "productDiscount", typ: u(null, "") },
        { json: "enabled", js: "enabled", typ: true },
        { json: "enableForSubscription", js: "enableForSubscription", typ: true },
        { json: "postpaidEnabled", js: "postpaidEnabled", typ: true },
        { json: "prepaidEnabled", js: "prepaidEnabled", typ: true },
        { json: "bonusEnabled", js: "bonusEnabled", typ: true },
        { json: "newEnabled", js: "newEnabled", typ: true },
        { json: "topSellingEnabled", js: "topSellingEnabled", typ: true },
        { json: "todaySpecialEnabled", js: "todaySpecialEnabled", typ: true },
    ], false),
    "ProductCategoryList": o([
        { json: "productCategoryId", js: "productCategoryId", typ: 0 },
        { json: "productMainCategoryId", js: "productMainCategoryId", typ: 0 },
        { json: "productCategoryName", js: "productCategoryName", typ: "" },
        { json: "productMainCategoryName", js: "productMainCategoryName", typ: u(null, "") },
        { json: "productCategoryImageUrl", js: "productCategoryImageUrl", typ: "" },
        { json: "productCategoryImageWebUrl", js: "productCategoryImageWebUrl", typ: null },
        { json: "productCategoryIsEnabled", js: "productCategoryIsEnabled", typ: true },
        { json: "productCategorySubscriptionEnabled", js: "productCategorySubscriptionEnabled", typ: true },
        { json: "productCategoryProductEnabled", js: "productCategoryProductEnabled", typ: true },
        { json: "productCategoryDescription", js: "productCategoryDescription", typ: "" },
        { json: "productCategoryLocationId", js: "productCategoryLocationId", typ: "" },
        { json: "productCategoryEnabled", js: "productCategoryEnabled", typ: true },
        { json: "productCategoryOrderIndex", js: "productCategoryOrderIndex", typ: 0 },
        { json: "productCategoryPercentageEnabled", js: "productCategoryPercentageEnabled", typ: true },
        { json: "productCategoryPercentage", js: "productCategoryPercentage", typ: "" },
        { json: "productCategoryExceptionEnabled", js: "productCategoryExceptionEnabled", typ: true },
        { json: "productCategoryProductCount", js: "productCategoryProductCount", typ: null },
        { json: "productCategoryContentId", js: "productCategoryContentId", typ: 0 },
    ], false),
    "ServerTime": o([
        { json: "month", js: "month", typ: "" },
        { json: "hour", js: "hour", typ: "" },
        { json: "year", js: "year", typ: "" },
        { json: "allowedEveningHour", js: "allowedEveningHour", typ: "" },
        { json: "allowedHour", js: "allowedHour", typ: "" },
        { json: "allowedMinute", js: "allowedMinute", typ: "" },
        { json: "day", js: "day", typ: "" },
        { json: "allowedEveningMinute", js: "allowedEveningMinute", typ: "" },
        { json: "minute", js: "minute", typ: "" },
    ], false),
    "SliderList": o([
        { json: "sliderId", js: "sliderId", typ: 0 },
        { json: "sliderName", js: "sliderName", typ: "" },
        { json: "sliderDescription", js: "sliderDescription", typ: "" },
        { json: "sliderIsEnabled", js: "sliderIsEnabled", typ: true },
        { json: "sliderLocationId", js: "sliderLocationId", typ: 0 },
        { json: "sliderImageUrl", js: "sliderImageUrl", typ: "" },
        { json: "sliderImageWebUrl", js: "sliderImageWebUrl", typ: "" },
        { json: "sliderOrderIndex", js: "sliderOrderIndex", typ: 0 },
        { json: "sliderCategoryId", js: "sliderCategoryId", typ: 0 },
        { json: "sliderCategoryName", js: "sliderCategoryName", typ: "" },
        { json: "sliderCategoryMasterId", js: "sliderCategoryMasterId", typ: 0 },
        { json: "sliderCategoryMasterName", js: "sliderCategoryMasterName", typ: null },
    ], false),
    "SpecialOfferList": o([
        { json: "specialOfferId", js: "specialOfferId", typ: 0 },
        { json: "specialOfferName", js: "specialOfferName", typ: "" },
        { json: "specialOfferDescription", js: "specialOfferDescription", typ: "" },
        { json: "specialOfferIsEnabled", js: "specialOfferIsEnabled", typ: true },
        { json: "specialOfferLocationId", js: "specialOfferLocationId", typ: 0 },
        { json: "specialOfferImageUrl", js: "specialOfferImageUrl", typ: "" },
        { json: "specialOfferOrderIndex", js: "specialOfferOrderIndex", typ: 0 },
    ], false),
    "TopSellingProducts": o([
        { json: "topProductsList", js: "topProductsList", typ: a(r("ProductsList")) },
        { json: "topProductCatId", js: "topProductCatId", typ: 0 },
    ], false),
    "VendorAdditionalInfoList": o([
        { json: "vendorAdditionalInfoId", js: "vendorAdditionalInfoId", typ: 0 },
        { json: "vendorAdditionalInfoName", js: "vendorAdditionalInfoName", typ: "" },
        { json: "vendorAdditionalInfoDescription", js: "vendorAdditionalInfoDescription", typ: "" },
        { json: "vendorAdditionalInfoEnabled", js: "vendorAdditionalInfoEnabled", typ: true },
        { json: "vendorAdditionalInfoLocationId", js: "vendorAdditionalInfoLocationId", typ: 0 },
        { json: "vendorAdditionalInfoImageUrl", js: "vendorAdditionalInfoImageUrl", typ: "" },
        { json: "vendorAdditionalInfoCategory", js: "vendorAdditionalInfoCategory", typ: "" },
        { json: "vendorAdditionalInfoWebImageUrl", js: "vendorAdditionalInfoWebImageUrl", typ: u(null, "") },
    ], false),
    "Metric": [
        "gm",
        "Kg",
        "Litre",
        "litre",
        "ml",
        "Nos",
    ],
    "ProductReturnMode": [
        "Both",
        "Refund",
    ],
    "ProductType": [
        "Less than Rs 300",
        "Rated 4+",
        "Rs 300 - Rs 500",
    ],
    "LanguageOptionImgURL": [
        "NA",
        "500ml",
    ],
    "ProductReturnableComp": [
        "Bottle",
        "NA",
    ],
};
