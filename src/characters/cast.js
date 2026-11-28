// One consistent cast. Every character is the same rig; only wardrobe and
// features change, so proportions never drift between poses or scenes.
export const NAVY = '#0E1B26', BRAND_TEAL = '#0F766E', FREIGHT = '#1E5A73';

export const COURIER = {
  name: 'Amicis courier',
  skin: '#B57A55', hair: '#1E1814', brow: '#1E1814', hairStyle: 'short',
  top: BRAND_TEAL, yoke: NAVY, collar: NAVY, cuff: NAVY, sleeve: 'short',
  trousers: '#1A2A37', stripe: '#0F766E', shoes: '#1B2026', sole: '#E6E9E8',
  belt: '#0E171F', badge: BRAND_TEAL, cap: NAVY, brim: '#0E1A24', capLogo: BRAND_TEAL,
};

export const SUPPLIER = { // cotton-binding manufacturer (origin)
  name: 'Supplier',
  skin: '#D7A57F', hair: '#9AA0A4', brow: '#7C8186', hairStyle: 'short', glasses: '#3C3F44',
  top: '#C9DCE8', sleeve: 'rolled', collar: '#B3C8D6',
  jacket: null, vestBase: null,
  trousers: '#5C6670', shoes: '#5A3B2A', sole: '#3A271C', belt: '#3A271C',
};
SUPPLIER.top = '#CFE0EA';

export const WORKER = { // hub operative
  name: 'Warehouse operative',
  skin: '#7E5136', hair: '#151110', hairStyle: 'short',
  top: '#22323F', vest: '#E9B43A', sleeve: 'long', cuffLong: '#22323F',
  trousers: '#2D3A45', shoes: '#2A2A28', sole: '#C9A35A', hardhat: '#F5F7F6', gloves: '#3F4A52',
};

export const SCANNER = { // second operative at the scan station
  name: 'Scan operative',
  skin: '#EBC3A0', hair: '#5A3420', hairStyle: 'ponytail', brow: '#4A2A18',
  top: '#1E5A73', vest: '#E9B43A', sleeve: 'short', cuff: '#174A5F',
  trousers: '#2D3A45', shoes: '#2A2A28', sole: '#C9A35A', hardhat: '#F5F7F6',
};

export const HANDLER = { // destination port / airport operative
  name: 'Handling operative',
  skin: '#C48A62', hair: '#2A1C14', hairStyle: 'short', beard: '#2A1C14',
  top: '#2B3B48', vest: '#0F766E', sleeve: 'long', cuffLong: '#2B3B48',
  trousers: '#33414C', shoes: '#26282A', sole: '#BFC5C8', hardhat: '#E9B43A', gloves: '#46525A',
};

export const RECIPIENT = { // the businessman who ordered the binding
  name: 'Recipient',
  skin: '#6E452F', hair: '#17110E', hairStyle: 'short', beard: '#17110E',
  top: '#6B5646', jacket: '#6B5646', shirt: '#F3F1EC', sleeve: 'long', cuffLong: '#F3F1EC',
  trousers: '#3A3F45', shoes: '#2B1D16', sole: '#1A1310', belt: '#1A1310',
};
