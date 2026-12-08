import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', '.data/**/*', 'node_modules/**/*', 'android-project/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
