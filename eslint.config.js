// eslint.config.js
import js from '@eslint/js';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';

export default defineConfig([
    js.configs.recommended,
    {
        files: ['src/**/*.{js,jsx,ts,tsx}', 'electron-main.js', 'server/**/*.js'],
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: 'module',
            parserOptions: { ecmaFeatures: { jsx: true } },
            globals: {
                window: 'readonly',
                document: 'readonly',
                navigator: 'readonly',
                NodeJS: 'readonly'
            }
        },
        plugins: { react, 'react-hooks': reactHooks },
        rules: {
            ...react.configs.recommended.rules,
            ...reactHooks.configs.recommended.rules
        },
        settings: { react: { version: 'detect' } }
    },
    {
        ignores: [
            'dist/**',
            'release/**',
            'server/node_modules/**'
        ]
    }
]);
