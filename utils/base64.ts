const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function btoa(input: string): string {
  const str = String(input);
  let block = 0;
  let output = '';
  let pr = 0;

  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i);
    if (charCode > 0xff) {
      throw new Error('Invalid character in btoa');
    }
    block = (block << 8) | charCode;
    pr += 8;
    while (pr >= 6) {
      pr -= 6;
      const index = (block >> pr) & 63;
      output += chars.charAt(index);
    }
  }

  if (pr > 0) {
    const index = (block << (6 - pr)) & 63;
    output += chars.charAt(index);
    while (output.length % 4 !== 0) {
      output += '=';
    }
  }

  return output;
}
