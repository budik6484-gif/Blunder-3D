package id.rakit.studio;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

public final class OutputProvider extends ContentProvider {
    public boolean onCreate(){ return true; }
    public String getType(Uri uri){ return "application/vnd.android.package-archive"; }
    private File file(Uri uri){
        if (!uri.getPath().matches("/[0-9a-f-]{36}[.]apk")) throw new IllegalArgumentException();
        return new File(getContext().getCacheDir(),uri.getLastPathSegment());
    }
    public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{
        if(!"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(uri),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri u,String[] columns,String s,String[] args,String order){
        if(columns==null) columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(columns);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String col:columns) row.add(OpenableColumns.SIZE.equals(col)?file(u).length():
                OpenableColumns.DISPLAY_NAME.equals(col)?file(u).getName():null);
        return cursor;
    }
    public Uri insert(Uri uri,ContentValues v){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
