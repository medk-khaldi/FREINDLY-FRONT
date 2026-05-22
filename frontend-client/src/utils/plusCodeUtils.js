// Standalone offline Open Location Code (Plus Code) encoder in JavaScript.
// Ported from Google's official implementation to run offline without dependencies.

const SEPARATOR_ = '+';
const SEPARATOR_POSITION_ = 8;
const PADDING_CHARACTER_ = '0';
const CODE_ALPHABET_ = '23456789CFGHJMPQRVWX';
const ENCODING_BASE_ = CODE_ALPHABET_.length;
const LATITUDE_MAX_ = 90;
const LONGITUDE_MAX_ = 180;
const MIN_DIGIT_COUNT_ = 2;
const MAX_DIGIT_COUNT_ = 15;
const PAIR_CODE_LENGTH_ = 10;
const PAIR_PRECISION_ = Math.pow(ENCODING_BASE_, 3);
const GRID_CODE_LENGTH_ = MAX_DIGIT_COUNT_ - PAIR_CODE_LENGTH_;
const GRID_COLUMNS_ = 4;
const GRID_ROWS_ = 5;
const FINAL_LAT_PRECISION_ = PAIR_PRECISION_ * Math.pow(GRID_ROWS_, (MAX_DIGIT_COUNT_ - PAIR_CODE_LENGTH_));
const FINAL_LNG_PRECISION_ = PAIR_PRECISION_ * Math.pow(GRID_COLUMNS_, (MAX_DIGIT_COUNT_ - PAIR_CODE_LENGTH_));

const locationToIntegers = function(latitude, longitude) {
  var latVal = Math.floor(latitude * FINAL_LAT_PRECISION_);
  latVal += LATITUDE_MAX_ * FINAL_LAT_PRECISION_;
  if (latVal < 0) {
    latVal = 0;
  } else if (latVal >= 2 * LATITUDE_MAX_ * FINAL_LAT_PRECISION_) {
    latVal = 2 * LATITUDE_MAX_ * FINAL_LAT_PRECISION_ - 1;
  }
  var lngVal = Math.floor(longitude * FINAL_LNG_PRECISION_);
  lngVal += LONGITUDE_MAX_ * FINAL_LNG_PRECISION_;
  if (lngVal < 0) {
    lngVal =
      (lngVal % (2 * LONGITUDE_MAX_ * FINAL_LNG_PRECISION_)) +
      2 * LONGITUDE_MAX_ * FINAL_LNG_PRECISION_;
  } else if (lngVal >= 2 * LONGITUDE_MAX_ * FINAL_LNG_PRECISION_) {
    lngVal = lngVal % (2 * LONGITUDE_MAX_ * FINAL_LNG_PRECISION_);
  }
  return [latVal, lngVal];
};

const encodeIntegers = function(latInt, lngInt, codeLength) {
  if (typeof codeLength === 'undefined') {
    codeLength = 10;
  } else {
    codeLength = Math.min(MAX_DIGIT_COUNT_, Number(codeLength));
  }
  if (isNaN(latInt) || isNaN(lngInt) || isNaN(codeLength)) {
    throw new Error('ValueError: Parameters are not numbers');
  }
  if (codeLength < MIN_DIGIT_COUNT_ ||
      (codeLength < PAIR_CODE_LENGTH_ && codeLength % 2 === 1)) {
    throw new Error('IllegalArgumentException: Invalid Open Location Code length');
  }
  const code = new Array(MAX_DIGIT_COUNT_ + 1);
  code[SEPARATOR_POSITION_] = SEPARATOR_;

  if (codeLength > PAIR_CODE_LENGTH_) {
    for (let i = MAX_DIGIT_COUNT_ - PAIR_CODE_LENGTH_; i >= 1; i--) {
      var latDigit = latInt % GRID_ROWS_;
      var lngDigit = lngInt % GRID_COLUMNS_;
      var ndx = latDigit * GRID_COLUMNS_ + lngDigit;
      code[SEPARATOR_POSITION_ + 2 + i] = CODE_ALPHABET_.charAt(ndx);
      latInt = Math.floor(latInt / GRID_ROWS_);
      lngInt = Math.floor(lngInt / GRID_COLUMNS_);
    }
  } else {
    latInt = Math.floor(latInt / Math.pow(GRID_ROWS_, GRID_CODE_LENGTH_));
    lngInt = Math.floor(lngInt / Math.pow(GRID_COLUMNS_, GRID_CODE_LENGTH_));
  }

  code[SEPARATOR_POSITION_ + 1] = CODE_ALPHABET_.charAt(latInt % ENCODING_BASE_);
  code[SEPARATOR_POSITION_ + 2] = CODE_ALPHABET_.charAt(lngInt % ENCODING_BASE_);
  latInt = Math.floor(latInt / ENCODING_BASE_);
  lngInt = Math.floor(lngInt / ENCODING_BASE_);

  for (let i = PAIR_CODE_LENGTH_ / 2 + 1; i >= 0; i -= 2) {
    code[i] = CODE_ALPHABET_.charAt(latInt % ENCODING_BASE_);
    code[i + 1] = CODE_ALPHABET_.charAt(lngInt % ENCODING_BASE_);
    latInt = Math.floor(latInt / ENCODING_BASE_);
    lngInt = Math.floor(lngInt / ENCODING_BASE_);
  }

  if (codeLength >= SEPARATOR_POSITION_) {
    return code.slice(0, codeLength + 1).join('');
  }
  return code.slice(0, codeLength).join('') +
      Array(SEPARATOR_POSITION_ - codeLength + 1).join(PADDING_CHARACTER_) + SEPARATOR_;
};

export const encodeLocation = function(latitude, longitude, codeLength) {
  latitude = Number(latitude);
  longitude = Number(longitude);
  if (isNaN(latitude) || isNaN(longitude)) return '';
  const locationIntegers = locationToIntegers(latitude, longitude);
  return encodeIntegers(locationIntegers[0], locationIntegers[1], codeLength);
};

export const getShortPlusCode = function(latitude, longitude) {
  const fullCode = encodeLocation(latitude, longitude, 11);
  if (!fullCode || fullCode.length < 8) return '';
  return fullCode.substring(4); // Returns the short version (e.g. R35R+972)
};
