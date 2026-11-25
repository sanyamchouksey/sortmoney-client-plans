/* Each client plan's password, kept only as a salted fingerprint (PBKDF2-SHA256): the passwords themselves
   are never stored. Set or change one with:  node scripts/set-password.mjs <client>
   A plan that is not listed here is "not found" online. */

export const PASSWORDS = {
  "yashkarwa": {
    "salt": "7b66f5265151665fe5d6823db2f3e326",
    "iterations": 30000,
    "hash": "dc086462a680a54b0f71066a84b55bbdcd249cde5d55c5716db822a9a4dad1e1"
  },
  "vihaan": {
    "salt": "e64f7fe0529230d906ed990135561a11",
    "iterations": 30000,
    "hash": "fb203d19b4cb825c3be21154436a295663cd64a7c0830283a92e26ab51c70655"
  }
};
