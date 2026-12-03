import assert from 'node:assert/strict';
import {decide} from '../www/js/library-cloud.js';
const cases=[
  [
    null,
    null,
    [],
    "none"
  ],
  [
    null,
    {
      "hash": "r"
    },
    [],
    "download"
  ],
  [
    {
      "hash": "l"
    },
    null,
    [],
    "upload"
  ],
  [
    {
      "hash": "r",
      "pendingUpload": true
    },
    {
      "hash": "r"
    },
    [],
    "mark"
  ],
  [
    {
      "hash": "l",
      "pendingUpload": true
    },
    {
      "hash": "r"
    },
    [],
    "upload"
  ],
  [
    {
      "hash": "l"
    },
    {
      "hash": "r"
    },
    [
      {
        "hash": "l"
      }
    ],
    "download"
  ],
  [
    {
      "hash": "l"
    },
    {
      "hash": "r"
    },
    [],
    "conflict"
  ]
];
for(const [local,latest,versions,expected] of cases)assert.equal(decide(local,latest,versions),expected);
console.log('7 decisões de sincronização verificadas.');
