import { TestBed } from '@angular/core/testing';

import { AccessControlService  } from './access-controll-service';

describe('AccessControllService', () => {
  let service: AccessControlService ;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AccessControlService );
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
