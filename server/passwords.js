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
  },
  "concentrationcheck": {
    "salt": "6607dacfd6b0793ec0bedcb7d83bd9d6",
    "iterations": 30000,
    "hash": "752c7f5525700ef1d6dcf643acaa712644579d1a0f4946e96b764f19893ff419"
  },
  "drgauravsorted": {
    "salt": "c80d1e35b3acfe001e96f118302112af",
    "iterations": 30000,
    "hash": "4a0ff60494703130acd8696badab7631b48c46c5956681f181667a830b1ed55a"
  },
  "lalitmausaji": {
    "salt": "82f97d4159f4a8297df0165adaf05886",
    "iterations": 30000,
    "hash": "1ecd7ce911446d7ef15ed463b51e834e0f8f5ca8d67856b344ec4cac65c9bb5e"
  },
  "yashkarwa1": {
    "salt": "7b66f5265151665fe5d6823db2f3e326",
    "iterations": 30000,
    "hash": "dc086462a680a54b0f71066a84b55bbdcd249cde5d55c5716db822a9a4dad1e1"
  },
  "drgauravsorted1": {
    "salt": "c80d1e35b3acfe001e96f118302112af",
    "iterations": 30000,
    "hash": "4a0ff60494703130acd8696badab7631b48c46c5956681f181667a830b1ed55a"
  }
};
