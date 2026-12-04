import { Component, OnInit, OnDestroy, Input, Output, EventEmitter } from '@angular/core';
import { FormControl } from '@angular/forms';
import { EMPTY, Subscription, timer } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';



@Component({
  selector: 'app-user-search',
  templateUrl: './user-search.component.html',
  styleUrls: ['./user-search.component.css']
})
export class UserSearchComponent implements OnInit, OnDestroy {

  usersToFilter: any[] = [];

  noResults = false;
  priorSelect: any
  selectedUser:any
  btnTxt:string
  cantClick:boolean = false;

  disableButton:boolean = false;
  @Input() filterSelf = true;

  @Output() userSelected = new EventEmitter();

  userSelect(user){
    this.priorSelect = this.selectedUser;
    this.selectedUser = user;
    this.disableButton = true;
    this.userSelected.emit(user);
  }

  @Input() set buttonText(text){
    if(text!=undefined&&text!=null){
      this.btnTxt = text;
    }else{
      this.btnTxt = "Seach";
    }
  }

  userSearchType:string = 'all';
  @Input() set type(_type){
    if (_type != null && _type != undefined && _type.length > 0) {
      this.userSearchType = _type;
    } else {
      this.userSearchType = 'all'
    }
  }

  @Input() set filterUser(users){
    if(users != null && users != undefined && users.length>0){
      this.usersToFilter = users;
    }else{
      this.usersToFilter = []
    }
  }

  message:string

  filterUsers(master, remove){
    remove.forEach(element => {
      let index = master.indexOf(element)
      if(index >-1 ){
        master.splice(index, 1);
      }
    });
    return master;
  }

  userCtrl = new FormControl();
  foundUsers: any[]
  search: string

  private searchSubscription: Subscription;

  constructor(private users: UserService, private Auth: AuthService) {}

  ngOnInit() {
    if (this.filterSelf) {
      this.usersToFilter.push(this.Auth.getUser());
    }

    this.searchSubscription = this.userCtrl.valueChanges.pipe(
      switchMap(value => {
        this.foundUsers = [];
        this.message = '';
        if (typeof value !== 'string' || value.trim().length < 3) {
          return EMPTY;
        }

        this.disableButton = false;
        return timer(400).pipe(
          switchMap(() => this.users.userSearch(value.trim(), this.userSearchType)),
          catchError(() => {
            this.message = 'Search failed. Edit the battle tag to try again.';
            return EMPTY;
          })
        );
      })
    ).subscribe(results => {
      if (results.length === 0) {
        this.userCtrl.setErrors({ noMatch: true });
      }
      this.foundUsers = this.filterUsers(results, this.usersToFilter);
    });
  }

  ngOnDestroy() {
    this.searchSubscription.unsubscribe();
  }
}
