import globals from 'globals';
// Catches undefined identifiers (e.g. a forgotten import) and leftovers that a syntax check cannot see.
export default [{files:['web/js/**/*.js'],languageOptions:{ecmaVersion:2023,sourceType:'module',globals:{...globals.browser}},rules:{'no-undef':'error','no-unused-vars':['error',{varsIgnorePattern:'^_',argsIgnorePattern:'^_',caughtErrors:'none'}]}}];
