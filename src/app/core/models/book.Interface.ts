export class book{
    id:number=0;
    title:string="";
    description:string="";
    authors:string="";
    totalPage:number=0;
    ratings:string="";
    image:string="";
    publishedDate:string="";
    pageRead:number=0;
    state:string="";
    createdAt?:string;
    updatedAt?:string;
}

export class updateRequest{
    pageRead:number=0;
    state:string="";
    createdAt?:string;
    updatedAt?:string;
}