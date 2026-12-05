## Backend CI diagnostics (PHP 8.2)

### php -v
```
PHP 8.2.36 (cli) (built: Nov 21 2026 08:30:31) (NTS)
Copyright (c) The PHP Group
Zend Engine v4.2.36, Copyright (c) Zend Technologies
    with Zend OPcache v8.2.36, Copyright (c), by Zend Technologies
```
### captured step output
### middleware stack for cart/sync
```

  GET|HEAD   api/cart ................................ Api\CartController@show
  POST       api/cart/sync ........................... Api\CartController@sync

                                                            Showing [2] routes

```
### middleware stack for rider available-orders
```

  GET|HEAD       api/rider/available-orders Api\RiderController@availableOrde…

                                                            Showing [1] routes

```
#### artisan-keygen.log
```

   INFO  Application key set successfully.  

```
#### package-discover.log
```

  [37;44m INFO [39;49m Discovering packages.  

  laravel/pail [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  laravel/sail [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  laravel/sanctum [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  laravel/tinker [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  nesbot/carbon [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  nunomaduro/collision [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  nunomaduro/termwind [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m

```
#### phpunit.log
```
<<<<<<< HEAD
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/SalesAndBannersTest.php:89
  21  tests/Feature/SalesAndBannersTest.php:47
=======
  49  tests/Feature/SeededCatalogueMediaTest.php:36
>>>>>>> origin/arena/49f1b260-spargs

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SeededCatalogueMediaTest > no catal…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/SeededCatalogueMediaTest.php:36

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SeededCatalogueMediaTest > store in…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/SeededCatalogueMediaTest.php:36

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SpecialsEndpointTest > index lists…   QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SpecialsEndpointTest > products car…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SpecialsEndpointTest > inactive pro…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > owner can hir…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > owner can fir…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > owner can lis…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > developer can…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > roster is sco…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > store manager…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > store manager…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StaffManagementTest.php:24

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > orders are scop…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > store inventory…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > store inventory…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > store orders in…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > per page is cap…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > status update o…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > invalid transit…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > valid transitio…  QueryException   
  SQLSTATE[HY000]: General error: 1 duplicate column name: payment_method (Connection: sqlite, SQL: alter table "orders" add column "payment_method" varchar not null default 'card')

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+10 vendor frames [22m
  11  database/migrations/2026_12_05_000000_add_spargs_multiservice_domain.php:81
      [2m+37 vendor frames [22m
  49  tests/Feature/StoreOrderApiTest.php:35

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SeededCatalogueMediaTest >…   ModelNotFoundException   
  No query results for model [App\Models\Category].

<<<<<<< HEAD
  at vendor/laravel/framework/src/Illuminate/Database/Eloquent/Builder.php:689
    685▕         if (! is_null($model = $this->first($columns))) {
    686▕             return $model;
    687▕         }
    688▕ 
  ➜ 689▕         throw (new ModelNotFoundException)->setModel(get_class($this->model));
    690▕     }
    691▕ 
    692▕     /**
    693▕      * Execute the query and get the first result or call a callback.

      [2m+1 vendor frames [22m
  2   database/seeders/ProductSeeder.php:152
      [2m+23 vendor frames [22m
  26  tests/Feature/SeededCatalogueMediaTest.php:38

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SpecialsEndpointTest > products car…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Store, store-1, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/SpecialsEndpointTest.php:41

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\SpecialsEndpointTest > inactive pro…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: products.unit (Connection: sqlite, SQL: insert into "products" ("category_id", "name", "slug", "price", "is_active", "updated_at", "created_at") values (1, Live, live, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/SpecialsEndpointTest.php:73

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > owner can hir…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > owner can fir…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > owner can lis…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > developer can…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > roster is sco…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > store manager…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StaffManagementTest > store manager…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (Durban Central, durban-central, 1 Smith Street, -29.8587, 31.0218, 50, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StaffManagementTest.php:26

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > orders are scop…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > store inventory…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > store inventory…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > store orders in…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > per page is cap…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > status update o…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > invalid transit…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37

  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Feature\StoreOrderApiTest > valid transitio…  QueryException   
  SQLSTATE[23000]: Integrity constraint violation: 19 NOT NULL constraint failed: stores.city (Connection: sqlite, SQL: insert into "stores" ("name", "slug", "address", "latitude", "longitude", "delivery_radius_km", "is_active", "updated_at", "created_at") values (SO Store A, so-store-a, a, -29.85, 31.02, 10, 1, 2026-12-05 07:16:30, 2026-12-05 07:16:30))

  at vendor/laravel/framework/src/Illuminate/Database/Connection.php:825
    821▕                     $this->getName(), $query, $this->prepareBindings($bindings), $e
    822▕                 );
    823▕             }
    824▕ 
  ➜ 825▕             throw new QueryException(
    826▕                 $this->getName(), $query, $this->prepareBindings($bindings), $e
    827▕             );
    828▕         }
    829▕     }

      [2m+19 vendor frames [22m
  20  tests/Feature/StoreOrderApiTest.php:37


  Tests:    365 failed, 142 passed (408 assertions)
  Duration: 3.83s
=======
  Tests:    489 failed, 18 passed (69 assertions)
  Duration: 27.52s
>>>>>>> origin/arena/49f1b260-spargs

```
### bootstrap/cache
```
total 40
<<<<<<< HEAD
drwxr-xr-x 2 runner runner  4096 Dec  5 07:16 .
drwxr-xr-x 3 runner runner  4096 Dec  5 07:16 ..
-rw-r--r-- 1 runner runner    14 Dec  5 07:16 .gitignore
-rwxr-xr-x 1 runner runner   960 Dec  5 07:16 packages.php
-rwxr-xr-x 1 runner runner 21492 Dec  5 07:16 services.php
=======
drwxr-xr-x 2 runner runner  4096 Dec  5 07:20 .
drwxr-xr-x 3 runner runner  4096 Dec  5 07:19 ..
-rw-r--r-- 1 runner runner    14 Dec  5 07:19 .gitignore
-rwxr-xr-x 1 runner runner   960 Dec  5 07:20 packages.php
-rwxr-xr-x 1 runner runner 21492 Dec  5 07:20 services.php
>>>>>>> origin/arena/49f1b260-spargs
```
